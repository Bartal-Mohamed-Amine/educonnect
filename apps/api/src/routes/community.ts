import { translator, commentCreate, messageCreate, pageSchema, postCreate, postQuery, reportCreate } from '@educonnect/core';
import { and, asc, count, desc, eq, isNull, ne, or, sql, type SQLWrapper } from 'drizzle-orm';
import { Router } from 'express';
import { blocks, comments, conversations, db, messages, postLikes, posts, reports, users } from '../db';
import { optionalUser, requireUser } from '../lib/auth';
import { HttpError, likePattern, notFound, page, parse, uuidParams } from '../lib/http';
import { notify } from '../lib/notify';

export const communityRouter: Router = Router();
/** Nombre de signalements distincts qui masque un contenu en attendant la modération. */
const AUTO_HIDE = 3;

const author = { id: users.id, name: users.name, university: users.university, country: users.country, studentVerified: sql<boolean>`${users.studentVerifiedAt} is not null` };
const notBlocked = (viewer: string | null, other: SQLWrapper) => viewer
  ? sql`not exists (select 1 from ${blocks} b where (b.blocker_id = ${viewer} and b.blocked_id = ${other}) or (b.blocked_id = ${viewer} and b.blocker_id = ${other}))`
  : undefined;
async function isBlocked(a: string, b: string): Promise<boolean> {
  const [row] = await db.select().from(blocks)
    .where(or(and(eq(blocks.blockerId, a), eq(blocks.blockedId, b)), and(eq(blocks.blockerId, b), eq(blocks.blockedId, a)))).limit(1);
  return row !== undefined;
}
const excerpt = (s: string) => (s.length > 90 ? `${s.slice(0, 87)}…` : s);

const postView = (viewer: string | null) => ({
  id: posts.id, topic: posts.topic, body: posts.body, createdAt: posts.createdAt, author,
  likes: sql<number>`(select count(*)::int from ${postLikes} l where l.post_id = ${posts.id})`,
  liked: sql<boolean>`exists (select 1 from ${postLikes} l where l.post_id = ${posts.id} and l.user_id = ${viewer}::uuid)`,
  comments: sql<number>`(select count(*)::int from ${comments} c where c.post_id = ${posts.id} and c.hidden_at is null)`,
  mine: sql<boolean>`coalesce(${posts.authorId} = ${viewer}::uuid, false)`,
});
const visible = (viewer: string | null) => and(isNull(posts.hiddenAt), isNull(users.suspendedAt), notBlocked(viewer, posts.authorId));
const findPost = (id: string, viewer: string | null) =>
  db.select(postView(viewer)).from(posts).innerJoin(users, eq(users.id, posts.authorId)).where(and(eq(posts.id, id), visible(viewer))).then((r) => r[0]);

communityRouter.get('/posts', optionalUser, async (req, res) => {
  const q = parse(postQuery, req.query);
  const where = and(visible(req.viewerId), q.topic ? eq(posts.topic, q.topic) : undefined, q.country ? eq(posts.country, q.country) : undefined,
    q.q ? sql`unaccent(lower(${posts.body})) like unaccent(lower(${likePattern(q.q)}))` : undefined);
  const [items, [total]] = await Promise.all([
    db.select(postView(req.viewerId)).from(posts).innerJoin(users, eq(users.id, posts.authorId)).where(where).orderBy(desc(posts.createdAt), desc(posts.id)).limit(q.limit).offset(q.offset),
    db.select({ n: count() }).from(posts).innerJoin(users, eq(users.id, posts.authorId)).where(where),
  ]);
  res.json(page(items, total!.n, q));
});
communityRouter.post('/posts', requireUser, async (req, res) => {
  const input = parse(postCreate, req.body);
  const [row] = await db.insert(posts).values({ ...input, authorId: req.user.id, country: req.user.country }).returning();
  res.status(201).json(await findPost(row!.id, req.user.id));
});
communityRouter.get('/posts/:id', uuidParams, optionalUser, async (req, res) => {
  const id = req.params.id as string;
  const post = await findPost(id, req.viewerId);
  if (!post) throw notFound();
  const list = await db.select({
    id: comments.id, body: comments.body, createdAt: comments.createdAt, author, mine: sql<boolean>`coalesce(${comments.authorId} = ${req.viewerId}::uuid, false)`,
  }).from(comments).innerJoin(users, eq(users.id, comments.authorId))
    .where(and(eq(comments.postId, id), isNull(comments.hiddenAt), isNull(users.suspendedAt), notBlocked(req.viewerId, comments.authorId)))
    .orderBy(asc(comments.createdAt)).limit(300);
  res.json({ post, comments: list });
});
communityRouter.delete('/posts/:id', uuidParams, requireUser, async (req, res) => {
  const rows = await db.delete(posts).where(and(eq(posts.id, req.params.id as string), eq(posts.authorId, req.user.id))).returning({ id: posts.id });
  if (!rows.length) throw notFound();
  res.status(204).end();
});
communityRouter.put('/posts/:id/like', uuidParams, requireUser, async (req, res) => {
  const postId = req.params.id as string;
  if (!(await findPost(postId, req.user.id))) throw notFound();
  await db.insert(postLikes).values({ postId, userId: req.user.id }).onConflictDoNothing();
  res.status(204).end();
});
communityRouter.delete('/posts/:id/like', uuidParams, requireUser, async (req, res) => {
  await db.delete(postLikes).where(and(eq(postLikes.postId, req.params.id as string), eq(postLikes.userId, req.user.id)));
  res.status(204).end();
});
communityRouter.post('/posts/:id/comments', uuidParams, requireUser, async (req, res) => {
  const { body } = parse(commentCreate, req.body);
  const post = await findPost(req.params.id as string, req.user.id);
  if (!post) throw notFound();
  const [row] = await db.insert(comments).values({ postId: post.id, authorId: req.user.id, body }).returning();
  if (post.author.id !== req.user.id) {
    const [owner] = await db.select({ on: users.notifyCommunity, lang: users.lang }).from(users).where(eq(users.id, post.author.id));
    if (owner?.on) await notify({ userId: post.author.id, type: 'comment', title: translator(owner.lang)`${req.user.name} vous a répondu`, body: excerpt(body), link: `/post/${post.id}` });
  }
  res.status(201).json({ id: row!.id });
});
communityRouter.delete('/comments/:id', uuidParams, requireUser, async (req, res) => {
  const rows = await db.delete(comments).where(and(eq(comments.id, req.params.id as string), eq(comments.authorId, req.user.id))).returning({ id: comments.id });
  if (!rows.length) throw notFound();
  res.status(204).end();
});

communityRouter.post('/reports', requireUser, async (req, res) => {
  const input = parse(reportCreate, req.body);
  const table = input.targetType === 'post' ? posts : input.targetType === 'comment' ? comments : users;
  const [target] = await db.select({ id: table.id }).from(table).where(eq(table.id, input.targetId));
  if (!target) throw notFound();
  await db.insert(reports).values({ ...input, reporterId: req.user.id }).onConflictDoNothing();
  if (input.targetType !== 'user') {
    const [n] = await db.select({ n: count() }).from(reports)
      .where(and(eq(reports.targetType, input.targetType), eq(reports.targetId, input.targetId), isNull(reports.resolvedAt)));
    if (n!.n >= AUTO_HIDE) {
      const content = input.targetType === 'post' ? posts : comments;
      await db.update(content).set({ hiddenAt: new Date() }).where(and(eq(content.id, input.targetId), isNull(content.hiddenAt)));
    }
  }
  res.status(202).json({ message: 'Merci. L’équipe de modération va regarder.' });
});

communityRouter.get('/blocks', requireUser, async (req, res) => {
  res.json(await db.select(author).from(blocks).innerJoin(users, eq(users.id, blocks.blockedId)).where(eq(blocks.blockerId, req.user.id)));
});
communityRouter.put('/blocks/:id', uuidParams, requireUser, async (req, res) => {
  const blockedId = req.params.id as string;
  if (blockedId === req.user.id) throw new HttpError(400, 'Vous ne pouvez pas vous bloquer vous-même.');
  const [target] = await db.select({ id: users.id }).from(users).where(eq(users.id, blockedId));
  if (!target) throw notFound();
  await db.insert(blocks).values({ blockerId: req.user.id, blockedId }).onConflictDoNothing();
  res.status(204).end();
});
communityRouter.delete('/blocks/:id', uuidParams, requireUser, async (req, res) => {
  await db.delete(blocks).where(and(eq(blocks.blockerId, req.user.id), eq(blocks.blockedId, req.params.id as string)));
  res.status(204).end();
});

const other = (viewer: string) => sql`case when ${conversations.userA} = ${viewer} then ${conversations.userB} else ${conversations.userA} end`;
const isMember = (viewer: string) => or(eq(conversations.userA, viewer), eq(conversations.userB, viewer));

communityRouter.get('/conversations', requireUser, async (req, res) => {
  const me = req.user.id;
  res.json(await db.select({
    id: conversations.id, with: author, lastAt: conversations.lastAt,
    lastMessage: sql<string | null>`(select m.body from ${messages} m where m.conversation_id = ${conversations.id} order by m.created_at desc limit 1)`,
    unread: sql<number>`(select count(*)::int from ${messages} m where m.conversation_id = ${conversations.id} and m.sender_id <> ${me} and m.read_at is null)`,
  }).from(conversations).innerJoin(users, eq(users.id, other(me)))
    .where(and(isMember(me), notBlocked(me, users.id), sql`exists (select 1 from ${messages} m where m.conversation_id = ${conversations.id})`))
    .orderBy(desc(conversations.lastAt)).limit(100));
});
communityRouter.put('/conversations/with/:id', uuidParams, requireUser, async (req, res) => {
  const me = req.user.id; const them = req.params.id as string;
  if (me === them) throw new HttpError(400, 'Vous ne pouvez pas vous écrire à vous-même.');
  const [target] = await db.select({ id: users.id }).from(users).where(and(eq(users.id, them), isNull(users.suspendedAt)));
  if (!target || (await isBlocked(me, them))) throw notFound();
  const [userA, userB] = me < them ? [me, them] : [them, me];
  const pair = and(eq(conversations.userA, userA), eq(conversations.userB, userB));
  const [existing] = await db.select({ id: conversations.id }).from(conversations).where(pair);
  if (existing) { res.json(existing); return; }
  if (!req.user.studentVerifiedAt) throw new HttpError(403, 'Vérifiez votre statut étudiant pour envoyer un premier message.', 'non_verifie');
  await db.insert(conversations).values({ userA, userB }).onConflictDoNothing();
  const [created] = await db.select({ id: conversations.id }).from(conversations).where(pair);
  res.status(201).json(created);
});
async function openConversation(id: string, me: string) {
  const [row] = await db.select({ id: conversations.id, with: author }).from(conversations).innerJoin(users, eq(users.id, other(me)))
    .where(and(eq(conversations.id, id), isMember(me)));
  if (!row) throw notFound();
  return row;
}
communityRouter.get('/conversations/:id', uuidParams, requireUser, async (req, res) => {
  const q = parse(pageSchema, req.query);
  const me = req.user.id;
  const conversation = await openConversation(req.params.id as string, me);
  const list = await db.select().from(messages).where(eq(messages.conversationId, conversation.id)).orderBy(desc(messages.createdAt), desc(messages.id)).limit(q.limit).offset(q.offset);
  await db.update(messages).set({ readAt: new Date() }).where(and(eq(messages.conversationId, conversation.id), ne(messages.senderId, me), isNull(messages.readAt)));
  res.json({ with: conversation.with, messages: list.map((m) => ({ id: m.id, body: m.body, createdAt: m.createdAt, readAt: m.readAt, mine: m.senderId === me })) });
});
communityRouter.post('/conversations/:id/messages', uuidParams, requireUser, async (req, res) => {
  const { body } = parse(messageCreate, req.body);
  const me = req.user.id;
  const conversation = await openConversation(req.params.id as string, me);
  if (await isBlocked(me, conversation.with.id)) throw new HttpError(403, 'Vous ne pouvez plus écrire à cette personne.', 'bloque');
  const [row] = await db.insert(messages).values({ conversationId: conversation.id, senderId: me, body }).returning();
  await db.update(conversations).set({ lastAt: row!.createdAt }).where(eq(conversations.id, conversation.id));
  const [them] = await db.select({ on: users.notifyMessages }).from(users).where(eq(users.id, conversation.with.id));
  if (them?.on) await notify({ userId: conversation.with.id, type: 'message', title: req.user.name, body: excerpt(body), link: `/conversation/${conversation.id}` });
  res.status(201).json({ id: row!.id, body: row!.body, createdAt: row!.createdAt, readAt: null, mine: true });
});
