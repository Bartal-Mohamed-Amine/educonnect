import { dealInput, opportunityInput } from '@educonnect/core';
import { and, asc, count, eq, inArray, isNull, lt, min, sql } from 'drizzle-orm';
import { Router } from 'express';
import { z } from 'zod';
import { comments, db, deals, opportunities, posts, reports, users } from '../db';
import { closeAllSessions, requireRole, requireUser } from '../lib/auth';
import { HttpError, notFound, parse, uuidParams } from '../lib/http';

export const adminRouter: Router = Router();
adminRouter.use(requireUser, requireRole('moderator', 'admin'));

adminRouter.get('/reports', async (_req, res) => {
  const groups = await db.select({
    targetType: reports.targetType, targetId: reports.targetId, count: count(), createdAt: min(reports.createdAt),
    id: sql<string>`(array_agg(${reports.id} order by ${reports.createdAt}))[1]`,
    reason: sql<string>`mode() within group (order by ${reports.reason})`,
    details: sql<string>`string_agg(nullif(${reports.details}, ''), ' / ')`,
  }).from(reports).where(isNull(reports.resolvedAt)).groupBy(reports.targetType, reports.targetId).orderBy(sql`count(*) desc`).limit(100);
  const ids = (type: string) => groups.filter((g) => g.targetType === type).map((g) => g.targetId);
  const load = async <T>(list: string[], run: () => Promise<T[]>) => (list.length ? run() : []);
  const [p, c, u] = await Promise.all([
    load(ids('post'), () => db.select({ id: posts.id, preview: posts.body, authorName: users.name }).from(posts).innerJoin(users, eq(users.id, posts.authorId)).where(inArray(posts.id, ids('post')))),
    load(ids('comment'), () => db.select({ id: comments.id, preview: comments.body, authorName: users.name }).from(comments).innerJoin(users, eq(users.id, comments.authorId)).where(inArray(comments.id, ids('comment')))),
    load(ids('user'), () => db.select({ id: users.id, preview: sql<string>`'Compte signalé'`, authorName: users.name }).from(users).where(inArray(users.id, ids('user')))),
  ]);
  const byId = new Map([...p, ...c, ...u].map((x) => [x.id, x]));
  // Un contenu supprimé entre-temps par son auteur n'a plus rien à modérer.
  res.json(groups.filter((g) => byId.has(g.targetId)).map((g) => ({ ...g, details: g.details ?? '', preview: byId.get(g.targetId)!.preview, authorName: byId.get(g.targetId)!.authorName })));
});

const decision = z.object({ action: z.enum(['conserver', 'retirer', 'suspendre']) });
adminRouter.post('/reports/:id/resolve', uuidParams, async (req, res) => {
  const { action } = parse(decision, req.body);
  const [report] = await db.select().from(reports).where(eq(reports.id, req.params.id as string));
  if (!report) throw notFound();
  const { targetType, targetId } = report;
  let authorId: string | undefined;
  if (targetType === 'user') {
    if (action === 'retirer') throw new HttpError(400, 'Un compte se suspend, il ne se retire pas.');
    authorId = targetId;
  } else {
    const table = targetType === 'post' ? posts : comments;
    const [row] = await db.update(table).set({ hiddenAt: action === 'conserver' ? null : new Date() }).where(eq(table.id, targetId)).returning({ authorId: table.authorId });
    authorId = row?.authorId;
  }
  if (action === 'suspendre' && authorId) {
    const [target] = await db.select().from(users).where(eq(users.id, authorId));
    if (target && target.role !== 'student') throw new HttpError(403, 'Un membre de l’équipe ne peut pas être suspendu ici.', 'interdit');
    await db.update(users).set({ suspendedAt: new Date() }).where(eq(users.id, authorId));
    await closeAllSessions(authorId);
  }
  await db.update(reports).set({ resolvedAt: new Date(), resolvedBy: req.user.id })
    .where(and(eq(reports.targetType, targetType), eq(reports.targetId, targetId), isNull(reports.resolvedAt)));
  res.status(204).end();
});

/* Catalogue : réservé aux administrateurs. */
adminRouter.use('/catalog', requireRole('admin'));
const slugify = (s: string) => `${s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)}-${Date.now().toString(36)}`;

/** Fiches vérifiées il y a plus de 90 jours ou dont l'échéance est passée. */
adminRouter.get('/catalog/stale', async (_req, res) => {
  const old = sql`current_date - 90`;
  const [o, d] = await Promise.all([
    db.select({ id: opportunities.id, title: opportunities.title, url: opportunities.url, verifiedOn: opportunities.verifiedOn }).from(opportunities)
      .where(and(eq(opportunities.published, true), sql`(${lt(opportunities.verifiedOn, old)} or ${opportunities.deadline} < current_date)`)).orderBy(asc(opportunities.verifiedOn)),
    db.select({ id: deals.id, title: deals.title, url: deals.url, verifiedOn: deals.verifiedOn }).from(deals)
      .where(and(eq(deals.published, true), sql`(${lt(deals.verifiedOn, old)} or ${deals.validUntil} < current_date)`)).orderBy(asc(deals.verifiedOn)),
  ]);
  res.json([...o.map((x) => ({ ...x, type: 'opportunities' })), ...d.map((x) => ({ ...x, type: 'deals' }))]);
});
adminRouter.post('/catalog/opportunities', async (req, res) => {
  const input = parse(opportunityInput, req.body);
  const [row] = await db.insert(opportunities).values({ ...input, slug: slugify(input.title) }).returning({ id: opportunities.id });
  res.status(201).json(row);
});
adminRouter.patch('/catalog/opportunities/:id', uuidParams, async (req, res) => {
  const [row] = await db.update(opportunities).set({ ...parse(opportunityInput, req.body), verifiedOn: sql`current_date` }).where(eq(opportunities.id, req.params.id as string)).returning({ id: opportunities.id });
  if (!row) throw notFound();
  res.json(row);
});
adminRouter.post('/catalog/deals', async (req, res) => {
  const input = parse(dealInput, req.body);
  const [row] = await db.insert(deals).values({ ...input, slug: slugify(input.title) }).returning({ id: deals.id });
  res.status(201).json(row);
});
adminRouter.patch('/catalog/deals/:id', uuidParams, async (req, res) => {
  const [row] = await db.update(deals).set({ ...parse(dealInput, req.body), verifiedOn: sql`current_date` }).where(eq(deals.id, req.params.id as string)).returning({ id: deals.id });
  if (!row) throw notFound();
  res.json(row);
});
for (const [path, table] of [['opportunities', opportunities], ['deals', deals]] as const) {
  adminRouter.post(`/catalog/${path}/:id/verify`, uuidParams, async (req, res) => {
    await db.update(table).set({ verifiedOn: sql`current_date` }).where(eq(table.id, req.params.id as string));
    res.status(204).end();
  });
  adminRouter.post(`/catalog/${path}/:id/unpublish`, uuidParams, async (req, res) => {
    await db.update(table).set({ published: false }).where(eq(table.id, req.params.id as string));
    res.status(204).end();
  });
}
