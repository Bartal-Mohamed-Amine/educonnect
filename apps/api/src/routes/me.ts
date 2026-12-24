import { type Lang, profileSchema, pushTokenSchema, pageSchema, applicationCreate, applicationPatch } from '@educonnect/core';
import { and, count, desc, eq, isNull, sql } from 'drizzle-orm';
import { Router } from 'express';
import {
  applications, blocks, comments, conversations, db, messages, notifications, opportunities, posts, pushTokens, savedDeals, savedOpportunities, users,
} from '../db';
import { requireUser, toMe } from '../lib/auth';
import { inLang } from '../lib/localize';
import { langOf, notFound, page, parse, uuidParams } from '../lib/http';

export const meRouter: Router = Router();
meRouter.use(requireUser);

meRouter.get('/', (req, res) => { res.json(toMe(req.user)); });
meRouter.patch('/', async (req, res) => {
  const patch = parse(profileSchema, req.body);
  if (!Object.keys(patch).length) { res.json(toMe(req.user)); return; }
  const [user] = await db.update(users).set(patch).where(eq(users.id, req.user.id)).returning();
  res.json(toMe(user!));
});

/** Droit d'accès et de portabilité (RGPD). */
meRouter.get('/export', async (req, res) => {
  const id = req.user.id;
  const [savedOpp, savedDeal, apps, myPosts, myComments, myMessages, blocked] = await Promise.all([
    db.select().from(savedOpportunities).where(eq(savedOpportunities.userId, id)),
    db.select().from(savedDeals).where(eq(savedDeals.userId, id)),
    db.select().from(applications).where(eq(applications.userId, id)),
    db.select().from(posts).where(eq(posts.authorId, id)),
    db.select().from(comments).where(eq(comments.authorId, id)),
    db.select().from(messages).where(eq(messages.senderId, id)),
    db.select().from(blocks).where(eq(blocks.blockerId, id)),
  ]);
  res.json({
    exportedAt: new Date().toISOString(), profile: { ...toMe(req.user), studentEmail: req.user.studentEmail },
    savedOpportunities: savedOpp, savedDeals: savedDeal, applications: apps, posts: myPosts, comments: myComments, messages: myMessages, blocks: blocked,
  });
});

meRouter.put('/push-token', async (req, res) => {
  const { token } = parse(pushTokenSchema, req.body);
  await db.insert(pushTokens).values({ token, userId: req.user.id }).onConflictDoUpdate({ target: pushTokens.token, set: { userId: req.user.id } });
  res.status(204).end();
});
meRouter.delete('/push-token', async (req, res) => {
  const { token } = parse(pushTokenSchema, req.body);
  await db.delete(pushTokens).where(and(eq(pushTokens.token, token), eq(pushTokens.userId, req.user.id)));
  res.status(204).end();
});

meRouter.get('/notifications', async (req, res) => {
  const q = parse(pageSchema, req.query);
  const mine = eq(notifications.userId, req.user.id);
  const [items, [total], [unread]] = await Promise.all([
    db.select().from(notifications).where(mine).orderBy(desc(notifications.createdAt)).limit(q.limit).offset(q.offset),
    db.select({ n: count() }).from(notifications).where(mine),
    db.select({ n: count() }).from(notifications).where(and(mine, isNull(notifications.readAt))),
  ]);
  res.json({ ...page(items.map(({ dedupeKey: _d, userId: _u, ...n }) => n), total!.n, q), unread: unread!.n });
});
meRouter.get('/badges', async (req, res) => {
  const [[n], [m]] = await Promise.all([
    db.select({ n: count() }).from(notifications).where(and(eq(notifications.userId, req.user.id), isNull(notifications.readAt))),
    db.select({ n: count() }).from(messages).innerJoin(conversations, eq(conversations.id, messages.conversationId))
      .where(and(isNull(messages.readAt), sql`${messages.senderId} <> ${req.user.id}`, sql`${req.user.id} in (${conversations.userA}, ${conversations.userB})`)),
  ]);
  res.json({ notifications: n!.n, messages: m!.n });
});
meRouter.post('/notifications/read', async (req, res) => {
  await db.update(notifications).set({ readAt: new Date() }).where(and(eq(notifications.userId, req.user.id), isNull(notifications.readAt)));
  res.status(204).end();
});

const documentsIn = (lang: Lang, o: typeof opportunities.$inferSelect) => (lang === 'fr' ? null : (o.i18n?.[lang]?.documents ?? o.en?.documents)) ?? o.documents;
const applicationView = (lang: Lang) => ({
  id: applications.id, status: applications.status, notes: applications.notes, dueOn: applications.dueOn,
  documents: applications.documents, updatedAt: applications.updatedAt,
  opportunity: {
    id: opportunities.id, url: opportunities.url, deadline: opportunities.deadline,
    title: inLang(lang, opportunities.title, opportunities, 'title'),
    provider: inLang(lang, opportunities.provider, opportunities, 'provider'),
    amountLabel: inLang(lang, opportunities.amountLabel, opportunities, 'amountLabel'),
  },
});
const viewApplication = (id: string, userId: string, lang: Lang) =>
  db.select(applicationView(lang)).from(applications).innerJoin(opportunities, eq(opportunities.id, applications.opportunityId))
    .where(and(eq(applications.id, id), eq(applications.userId, userId))).then((r) => r[0]);

meRouter.get('/applications', async (req, res) => {
  res.json(await db.select(applicationView(langOf(req))).from(applications).innerJoin(opportunities, eq(opportunities.id, applications.opportunityId))
    .where(eq(applications.userId, req.user.id))
    .orderBy(sql`case ${applications.status} when 'a_faire' then 0 when 'envoye' then 1 else 2 end`, sql`${applications.dueOn} asc nulls last`, desc(applications.updatedAt)));
});
meRouter.post('/applications', async (req, res) => {
  const { opportunityId } = parse(applicationCreate, req.body);
  const [opportunity] = await db.select().from(opportunities).where(and(eq(opportunities.id, opportunityId), eq(opportunities.published, true)));
  if (!opportunity) throw notFound();
  await db.insert(applications).values({
    userId: req.user.id, opportunityId, dueOn: opportunity.deadline, documents: documentsIn(langOf(req), opportunity).map((label) => ({ label, done: false })),
  }).onConflictDoNothing();
  const [row] = await db.select({ id: applications.id }).from(applications)
    .where(and(eq(applications.userId, req.user.id), eq(applications.opportunityId, opportunityId)));
  res.status(201).json(await viewApplication(row!.id, req.user.id, langOf(req)));
});
meRouter.get('/applications/:id', uuidParams, async (req, res) => {
  const row = await viewApplication(req.params.id as string, req.user.id, langOf(req));
  if (!row) throw notFound();
  res.json(row);
});
meRouter.patch('/applications/:id', uuidParams, async (req, res) => {
  const patch = parse(applicationPatch, req.body);
  const id = req.params.id as string;
  const rows = await db.update(applications).set({ ...patch, updatedAt: new Date() })
    .where(and(eq(applications.id, id), eq(applications.userId, req.user.id))).returning({ id: applications.id });
  if (!rows.length) throw notFound();
  res.json(await viewApplication(id, req.user.id, langOf(req)));
});
meRouter.delete('/applications/:id', uuidParams, async (req, res) => {
  await db.delete(applications).where(and(eq(applications.id, req.params.id as string), eq(applications.userId, req.user.id)));
  res.status(204).end();
});
