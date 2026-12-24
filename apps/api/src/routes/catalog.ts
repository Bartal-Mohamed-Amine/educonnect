import { type Lang, dealQuery, distanceKm, nearbyQuery, opportunityQuery, pageSchema } from '@educonnect/core';
import { and, asc, between, count, desc, eq, sql, type SQL } from 'drizzle-orm';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';
import { Router } from 'express';
import { applications, db, deals, opportunities, places, savedDeals, savedOpportunities } from '../db';
import { optionalUser, requireUser } from '../lib/auth';
import { inLang, listInLang } from '../lib/localize';
import { langOf, likePattern, notFound, page, parse, uuidParams } from '../lib/http';

export const catalogRouter: Router = Router();

const today = sql`(now() at time zone 'Europe/Paris')::date`;
const matches = (haystack: SQL, q: string) => sql`unaccent(lower(${haystack})) like unaccent(lower(${likePattern(q)}))`;

/** Sans pays choisi, on montre ce qui vaut partout. Une recherche, elle, porte sur tout. */
const forCountry = (column: AnyPgColumn, country: string | undefined, searching: boolean) =>
  country ? sql`(${column} = '{}' or ${country} = any(${column}))` : searching ? undefined : sql`${column} = '{}'`;

function opportunityView(viewer: string | null, lang: Lang) {
  const o = opportunities;
  return {
    id: o.id, kind: o.kind, url: o.url, deadline: o.deadline, tags: o.tags, aidKey: o.aidKey, countries: o.countries, verifiedOn: o.verifiedOn,
    title: inLang(lang, o.title, o, 'title'), summary: inLang(lang, o.summary, o, 'summary'), body: inLang(lang, o.body, o, 'body'),
    provider: inLang(lang, o.provider, o, 'provider'), amountLabel: inLang(lang, o.amountLabel, o, 'amountLabel'), deadlineNote: inLang(lang, o.deadlineNote, o, 'deadlineNote'),
    steps: listInLang(lang, o.steps, o, 'steps'), documents: listInLang(lang, o.documents, o, 'documents'),
    saved: sql<boolean>`exists (select 1 from ${savedOpportunities} s where s.opportunity_id = opportunities.id and s.user_id = ${viewer}::uuid)`,
    applicationId: sql<string | null>`(select a.id from ${applications} a where a.opportunity_id = opportunities.id and a.user_id = ${viewer}::uuid)`,
  };
}
const dealView = (viewer: string | null, lang: Lang) => ({
  id: deals.id, category: deals.category, company: deals.company, url: deals.url, priceCents: deals.priceCents, regularPriceCents: deals.regularPriceCents,
  validUntil: deals.validUntil, countries: deals.countries, verifiedOn: deals.verifiedOn,
  title: inLang(lang, deals.title, deals, 'title'), summary: inLang(lang, deals.summary, deals, 'summary'), offerLabel: inLang(lang, deals.offerLabel, deals, 'offerLabel'),
  conditions: listInLang(lang, deals.conditions, deals, 'conditions'),
  saved: sql<boolean>`exists (select 1 from ${savedDeals} s where s.deal_id = deals.id and s.user_id = ${viewer}::uuid)`,
});
const liveDeal = and(eq(deals.published, true), sql`(${deals.validUntil} is null or ${deals.validUntil} >= ${today})`);

catalogRouter.get('/opportunities', optionalUser, async (req, res) => {
  const q = parse(opportunityQuery, req.query);
  const where = and(
    eq(opportunities.published, true),
    q.kind ? eq(opportunities.kind, q.kind) : undefined,
    forCountry(opportunities.countries, q.country, !!q.q),
    q.sort === 'echeance' ? sql`${opportunities.deadline} >= ${today}` : undefined,
    q.q ? matches(sql`${opportunities.title} || ' ' || ${opportunities.summary} || ' ' || ${opportunities.provider} || ' ' || array_to_string(${opportunities.tags}, ' ') || ' ' || coalesce(${opportunities.en} ->> 'title', '') || ' ' || coalesce(${opportunities.en} ->> 'summary', '') || ' ' || coalesce(jsonb_path_query_array(${opportunities.i18n}, '$.*.title')::text, '') || ' ' || coalesce(jsonb_path_query_array(${opportunities.i18n}, '$.*.summary')::text, '')`, q.q) : undefined,
  );
  const order = q.sort === 'echeance' ? [asc(opportunities.deadline)] : q.sort === 'recent' ? [desc(opportunities.createdAt)] : [sql`(${opportunities.countries} = '{}')`, asc(opportunities.rank)];
  const [items, [total]] = await Promise.all([
    db.select(opportunityView(req.viewerId, langOf(req))).from(opportunities).where(where).orderBy(...order, asc(opportunities.id)).limit(q.limit).offset(q.offset),
    db.select({ n: count() }).from(opportunities).where(where),
  ]);
  res.json(page(items, total!.n, q));
});
catalogRouter.get('/opportunities/by-aid/:key', async (req, res) => {
  const [row] = await db.select({ id: opportunities.id }).from(opportunities)
    .where(and(eq(opportunities.aidKey, String(req.params.key)), eq(opportunities.published, true)));
  if (!row) throw notFound();
  res.json(row);
});
catalogRouter.get('/opportunities/:id', uuidParams, optionalUser, async (req, res) => {
  const [row] = await db.select(opportunityView(req.viewerId, langOf(req))).from(opportunities)
    .where(and(eq(opportunities.id, req.params.id as string), eq(opportunities.published, true)));
  if (!row) throw notFound();
  res.json(row);
});
catalogRouter.put('/opportunities/:id/save', uuidParams, requireUser, async (req, res) => {
  const id = req.params.id as string;
  const [exists] = await db.select({ id: opportunities.id }).from(opportunities).where(and(eq(opportunities.id, id), eq(opportunities.published, true)));
  if (!exists) throw notFound();
  await db.insert(savedOpportunities).values({ userId: req.user.id, opportunityId: id }).onConflictDoNothing();
  res.status(204).end();
});
catalogRouter.delete('/opportunities/:id/save', uuidParams, requireUser, async (req, res) => {
  await db.delete(savedOpportunities).where(and(eq(savedOpportunities.userId, req.user.id), eq(savedOpportunities.opportunityId, req.params.id as string)));
  res.status(204).end();
});

catalogRouter.get('/deals', optionalUser, async (req, res) => {
  const q = parse(dealQuery, req.query);
  const where = and(liveDeal, forCountry(deals.countries, q.country, !!q.q), q.category ? eq(deals.category, q.category) : undefined,
    q.q ? matches(sql`${deals.title} || ' ' || ${deals.company} || ' ' || ${deals.summary} || ' ' || coalesce(${deals.en} ->> 'title', '')`, q.q) : undefined);
  const [items, [total]] = await Promise.all([
    db.select(dealView(req.viewerId, langOf(req))).from(deals).where(where).orderBy(sql`(${deals.countries} = '{}')`, asc(deals.rank), asc(deals.id)).limit(q.limit).offset(q.offset),
    db.select({ n: count() }).from(deals).where(where),
  ]);
  res.json(page(items, total!.n, q));
});
catalogRouter.get('/deals/:id', uuidParams, optionalUser, async (req, res) => {
  const [row] = await db.select(dealView(req.viewerId, langOf(req))).from(deals).where(and(eq(deals.id, req.params.id as string), eq(deals.published, true)));
  if (!row) throw notFound();
  res.json(row);
});
catalogRouter.put('/deals/:id/save', uuidParams, requireUser, async (req, res) => {
  const id = req.params.id as string;
  const [exists] = await db.select({ id: deals.id }).from(deals).where(and(eq(deals.id, id), eq(deals.published, true)));
  if (!exists) throw notFound();
  await db.insert(savedDeals).values({ userId: req.user.id, dealId: id }).onConflictDoNothing();
  res.status(204).end();
});
catalogRouter.delete('/deals/:id/save', uuidParams, requireUser, async (req, res) => {
  await db.delete(savedDeals).where(and(eq(savedDeals.userId, req.user.id), eq(savedDeals.dealId, req.params.id as string)));
  res.status(204).end();
});

catalogRouter.get('/saved', requireUser, async (req, res) => {
  parse(pageSchema, req.query);
  const [o, d] = await Promise.all([
    db.select(opportunityView(req.user.id, langOf(req))).from(opportunities).innerJoin(savedOpportunities, eq(savedOpportunities.opportunityId, opportunities.id))
      .where(and(eq(savedOpportunities.userId, req.user.id), eq(opportunities.published, true))).orderBy(desc(savedOpportunities.createdAt)).limit(200),
    db.select(dealView(req.user.id, langOf(req))).from(deals).innerJoin(savedDeals, eq(savedDeals.dealId, deals.id))
      .where(and(eq(savedDeals.userId, req.user.id), eq(deals.published, true))).orderBy(desc(savedDeals.createdAt)).limit(200),
  ]);
  res.json({ opportunities: o, deals: d });
});

/** La position sert au calcul puis est oubliée : ni enregistrée, ni journalisée. */
catalogRouter.post('/places/nearby', async (req, res) => {
  const { lat, lng, radiusKm } = parse(nearbyQuery, req.body);
  const dLat = radiusKm / 111;
  const dLng = radiusKm / (111 * Math.max(0.1, Math.cos((lat * Math.PI) / 180)));
  const rows = await db.select().from(places).where(and(between(places.lat, lat - dLat, lat + dLat), between(places.lng, lng - dLng, lng + dLng)));
  res.json(rows.map(({ externalId: _e, ...p }) => ({ ...p, distanceKm: Math.round(distanceKm({ lat, lng }, p) * 10) / 10 }))
    .filter((p) => p.distanceKm <= radiusKm).sort((a, b) => a.distanceKm - b.distanceKm).slice(0, 40));
});
