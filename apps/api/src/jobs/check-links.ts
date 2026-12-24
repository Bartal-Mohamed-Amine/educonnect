import { DESTINATIONS, countryName } from '@educonnect/core';
import { and, eq } from 'drizzle-orm';
import { db, deals, opportunities, pool } from '../db';

/** Signale les liens officiels qui ne répondent plus. À lancer de temps en temps, et avant une mise en ligne. */
const links = [
  ...await db.select({ title: opportunities.title, url: opportunities.url }).from(opportunities).where(and(eq(opportunities.published, true))),
  ...await db.select({ title: deals.title, url: deals.url }).from(deals).where(eq(deals.published, true)),
  ...Object.entries(DESTINATIONS).flatMap(([code, d]) => [{ title: `${countryName(code)}, études`, url: d.site }, { title: `${countryName(code)}, visa`, url: d.visa }]),
];
let bad = 0;
async function check({ title, url }: { title: string; url: string }) {
  try {
    const r = await fetch(url, { redirect: 'follow', signal: AbortSignal.timeout(20_000), headers: { 'user-agent': 'Mozilla/5.0 (compatible; EduConnect link check)' } });
    await r.body?.cancel();
    // 403 et 429 : le site existe mais refuse les robots.
    if (r.ok || r.status === 403 || r.status === 429) return;
    bad++; console.log(`${r.status}  ${title}  ${url}`);
  } catch (error) { bad++; console.log(`---  ${title}  ${url}  ${(error as Error).message}`); }
}
for (let i = 0; i < links.length; i += 8) await Promise.all(links.slice(i, i + 8).map(check));
console.log(`${links.length} liens vérifiés, ${bad} à revoir.`);
await pool.end();
