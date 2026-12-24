import { STATE_AID } from '@educonnect/core';
import { count, eq, inArray, sql } from 'drizzle-orm';
import { env } from '../env';
import { hashPassword } from '../lib/auth';
import { CHECKED_ON, DEALS, OPPORTUNITIES, PLACES } from './catalog-data';
import { comments, conversations, db, deals, messages, opportunities, places, pool, postLikes, posts, savedOpportunities, users } from './index';

/** Fiches fusionnées dans la liste mondiale. */
const RETIRED = ['eiffel-2027', ...Object.keys(STATE_AID).map((code) => `pays-${code.toLowerCase()}`)];
const excluded = (columns: string[]) => Object.fromEntries(columns.map((c) => [c, sql.raw(`excluded.${c.replace(/[A-Z]/g, (m) => `_${m.toLowerCase()}`)}`)]));

/** Relancer cette commande met à jour les fiches existantes sans toucher aux comptes ni aux favoris. */
async function seedCatalog() {
  await db.update(opportunities).set({ published: false }).where(inArray(opportunities.slug, RETIRED));
  await db.insert(opportunities).values(OPPORTUNITIES.map((o, i) => ({ ...o, rank: i + 1, verifiedOn: CHECKED_ON })))
    .onConflictDoUpdate({ target: opportunities.slug, set: excluded(['title', 'summary', 'body', 'provider', 'url', 'kind', 'amountLabel', 'deadline', 'deadlineNote', 'steps', 'documents', 'tags', 'aidKey', 'en', 'i18n', 'countries', 'rank', 'verifiedOn']) });
  await db.insert(deals).values(DEALS.map((d, i) => ({ ...d, rank: i + 1, verifiedOn: CHECKED_ON })))
    .onConflictDoUpdate({ target: deals.slug, set: excluded(['title', 'summary', 'company', 'url', 'category', 'offerLabel', 'priceCents', 'regularPriceCents', 'conditions', 'validUntil', 'en', 'i18n', 'countries', 'rank', 'verifiedOn']) });
  const [n] = await db.select({ n: count() }).from(places);
  if (n!.n === 0) await db.insert(places).values(PLACES);
  console.log(`${OPPORTUNITIES.length} fiches et ${DEALS.length} bons plans en place.`);
}

/** Comptes et conversations fictifs, pour essayer l'app en local. */
async function seedDemo() {
  if (env.NODE_ENV === 'production') throw new Error('Les données de démonstration sont interdites en production.');
  const [existing] = await db.select().from(users).where(eq(users.email, 'lina@demo.test'));
  if (existing) { console.log('Données de démonstration déjà présentes.'); return; }
  const passwordHash = await hashPassword('demo-educonnect');
  const verified = new Date();
  const people = await db.insert(users).values([
    { email: 'lina@demo.test', name: 'Lina', university: 'Université de Lille', field: 'Droit', city: 'Lille', country: 'FR', lang: 'fr', studentVerifiedAt: verified, passwordHash },
    { email: 'yanis@demo.test', name: 'Yanis', university: 'Université internationale de Rabat', field: 'Informatique', city: 'Rabat', country: 'MA', lang: 'fr', studentVerifiedAt: verified, passwordHash },
    { email: 'amara@demo.test', name: 'Amara', university: 'University of Lagos', field: 'Public health', city: 'Lagos', country: 'NG', lang: 'en', studentVerifiedAt: verified, passwordHash },
    { email: 'admin@demo.test', name: 'EduConnect', role: 'admin', studentVerifiedAt: verified, passwordHash },
  ]).returning();
  const [lina, yanis, amara] = people as [typeof people[0], typeof people[0], typeof people[0]];
  const ago = (hours: number) => new Date(Date.now() - hours * 36e5);
  const list = await db.insert(posts).values([
    { authorId: amara.id, country: 'NG', topic: 'aides', createdAt: ago(3), body: 'Applying for Stipendium Hungaricum before 15 January. Did anyone get their reference letters in English, or did the ministry ask for the original language?' },
    { authorId: yanis.id, country: 'MA', topic: 'logement', createdAt: ago(9), body: 'Pour la cité universitaire à Rabat, déposez la demande dès l’ouverture. L’année dernière j’ai attendu une semaine et il n’y avait plus de place dans la première cité.' },
    { authorId: lina.id, country: 'FR', topic: 'aides', createdAt: ago(27), body: 'Je pensais ne pas avoir droit à l’aide ponctuelle parce que je ne suis pas boursière. En fait si. Rendez-vous avec l’assistante sociale lundi, réponse en deux semaines.' },
    { authorId: yanis.id, country: 'MA', topic: 'bons_plans', createdAt: ago(50), body: 'Le pack étudiant GitHub fonctionne avec une adresse uir.ac.ma. La validation a pris trois jours.' },
  ]).returning();
  await db.insert(comments).values([
    { postId: list[0]!.id, authorId: yanis.id, createdAt: ago(2), body: 'English was fine for me. Upload them early, the site gets slow in the last days.' },
    { postId: list[0]!.id, authorId: amara.id, createdAt: ago(1), body: 'Thank you! That saves me a week.' },
    { postId: list[2]!.id, authorId: yanis.id, createdAt: ago(20), body: 'Bravo. Tu avais apporté quoi comme papiers ?' },
  ]);
  await db.insert(postLikes).values([{ postId: list[0]!.id, userId: lina.id }, { postId: list[0]!.id, userId: yanis.id }, { postId: list[1]!.id, userId: lina.id }]);
  const [a, b] = lina.id < yanis.id ? [lina.id, yanis.id] : [yanis.id, lina.id];
  const [conversation] = await db.insert(conversations).values({ userA: a, userB: b, lastAt: ago(1) }).returning();
  await db.insert(messages).values([
    { conversationId: conversation!.id, senderId: lina.id, createdAt: ago(2), readAt: ago(1.5), body: 'Salut ! Tu te souviens du nom du service au Crous pour l’aide ponctuelle ?' },
    { conversationId: conversation!.id, senderId: yanis.id, createdAt: ago(1), body: 'Oui, c’est le service social. Tu prends rendez-vous en ligne sur le site de ton Crous.' },
  ]);
  const [parcoursup] = await db.select().from(opportunities).where(eq(opportunities.slug, 'mobilite-parcoursup'));
  await db.insert(savedOpportunities).values({ userId: lina.id, opportunityId: parcoursup!.id });
  console.log('Comptes de démonstration : lina@demo.test, yanis@demo.test, amara@demo.test, admin@demo.test\nMot de passe : demo-educonnect');
}

await seedCatalog();
if (process.argv.includes('--demo')) await seedDemo();
await pool.end();
