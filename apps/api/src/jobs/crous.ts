import { sql } from 'drizzle-orm';
import { z } from 'zod';
import { db, places } from '../db';

/** Jeu de données ouvert du Cnous (Licence Ouverte), publié par le ministère de l'Enseignement supérieur. */
export const CROUS_URL = 'https://data.enseignementsup-recherche.gouv.fr/api/explore/v2.1/catalog/datasets/fr_crous_restauration_france_entiere/exports/json';

const number = z.union([z.number(), z.string().trim().min(1).transform(Number)]).pipe(z.number().finite());
const record = z.object({
  id: z.union([z.string(), z.number()]).transform(String), title: z.string().trim().min(1),
  lat: number, lon: number.optional(), lng: number.optional(),
  contact: z.string().nullish(), zone: z.string().nullish(), infos: z.string().nullish(),
}).loose();

const clean = (s: string) => s.replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/\s+/g, ' ').trim();

export function parseCrous(raw: unknown): (typeof places.$inferInsert)[] {
  if (!Array.isArray(raw)) throw new Error('Format inattendu : une liste était attendue.');
  const found = new Map<string, typeof places.$inferInsert>();
  for (const item of raw) {
    const r = record.safeParse(item);
    if (!r.success) continue;
    const lng = r.data.lon ?? r.data.lng;
    if (lng === undefined || Math.abs(r.data.lat) > 90 || Math.abs(lng) > 180 || (r.data.lat === 0 && lng === 0)) continue;
    const name = clean(r.data.title);
    const contact = clean(r.data.contact ?? '');
    found.set(r.data.id, {
      externalId: `crous:${r.data.id}`, name, lat: r.data.lat, lng, city: clean(r.data.zone ?? ''),
      address: (contact.startsWith(name) ? contact.slice(name.length).trim() : contact).slice(0, 300) || 'Adresse non précisée',
    });
  }
  return [...found.values()];
}

/** Remplace la liste entière, ou ne touche à rien si la source paraît incomplète. */
export async function saveCrous(rows: (typeof places.$inferInsert)[], minimum = 200): Promise<number> {
  if (rows.length < minimum) throw new Error(`Seulement ${rows.length} lieux reçus : import annulé.`);
  await db.transaction(async (tx) => {
    await tx.delete(places).where(sql`${places.externalId} like 'crous:%'`);
    for (let i = 0; i < rows.length; i += 500) await tx.insert(places).values(rows.slice(i, i + 500));
  });
  return rows.length;
}
