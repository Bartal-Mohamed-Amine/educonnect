import type { Session } from '@educonnect/core';
import { eq, sql } from 'drizzle-orm';
import { migrate } from 'drizzle-orm/node-postgres/migrator';
import request from 'supertest';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { createApp } from '../src/app';
import { db, deals, notifications, opportunities, places, pool, sessions, users } from '../src/db';
import { parseCrous, saveCrous } from '../src/jobs/crous';
import { sendDeadlineReminders } from '../src/jobs/reminders';
import { isAcademicEmail } from '../src/lib/academic';
import { testOutbox } from '../src/lib/mail';

const app = createApp({ rateLimits: false });
const PASSWORD = 'cheval-pile-agrafe';
let n = 0;

async function signUp(name = 'Ana', verified = false): Promise<Session & { auth: [string, string] }> {
  const res = await request(app).post('/api/auth/register').send({ email: `u${++n}@test.fr`, password: PASSWORD, name, lang: 'fr' }).expect(201);
  if (verified) await db.update(users).set({ studentVerifiedAt: new Date() }).where(eq(users.id, res.body.user.id));
  return { ...res.body, auth: ['Authorization', `Bearer ${res.body.accessToken}`] };
}
const lastCode = () => /\d{6}/.exec(testOutbox.at(-1)!.text)![0];
const inDays = (d: number) => sql<string>`((now() at time zone 'Europe/Paris')::date + ${d}::int)`;
async function addOpportunity(patch: Partial<typeof opportunities.$inferInsert> = {}) {
  const [row] = await db.insert(opportunities).values({ slug: `o${++n}`, kind: 'aide', title: 'Bourse d’études', summary: 'Une aide pour étudier', provider: 'Crous', url: 'https://example.org', documents: ['RIB'], ...patch }).returning();
  return row!;
}
const post = (auth: [string, string], body = 'Bonjour à toutes et à tous') => request(app).post('/api/community/posts').set(...auth).send({ topic: 'aides', body }).expect(201).then((r) => r.body);

beforeAll(async () => { await migrate(db, { migrationsFolder: './drizzle' }); });
beforeEach(async () => {
  await db.execute(sql`truncate users, opportunities, deals, places, reports restart identity cascade`);
  testOutbox.length = 0;
});
afterAll(() => pool.end());

describe('comptes et sessions', () => {
  it('inscrit, connecte, et ne renvoie jamais le mot de passe', async () => {
    const s = await signUp();
    expect(JSON.stringify(s)).not.toMatch(/argon2|password/i);
    await request(app).post('/api/auth/login').send({ email: s.user.email.toUpperCase(), password: PASSWORD }).expect(200);
    await request(app).post('/api/auth/login').send({ email: s.user.email, password: 'faux-mot-de-passe' }).expect(401);
    await request(app).post('/api/auth/register').send({ email: s.user.email, password: PASSWORD, name: 'Bis' }).expect(409);
  });
  it('même réponse pour un compte inconnu et un mauvais mot de passe', async () => {
    const s = await signUp();
    const a = await request(app).post('/api/auth/login').send({ email: s.user.email, password: 'x' });
    const b = await request(app).post('/api/auth/login').send({ email: 'inconnu@test.fr', password: 'x' });
    expect([a.status, a.body]).toEqual([b.status, b.body]);
  });
  it('ignore un rôle envoyé par le client', async () => {
    const r = await request(app).post('/api/auth/register').send({ email: 'pirate@test.fr', password: PASSWORD, name: 'Pirate', role: 'admin' }).expect(201);
    expect(r.body.user.role).toBe('student');
    const p = await request(app).patch('/api/me').set('Authorization', `Bearer ${r.body.accessToken}`).send({ role: 'admin', name: 'Pirate2', studentVerifiedAt: '2026-01-01' }).expect(200);
    expect(p.body).toMatchObject({ role: 'student', name: 'Pirate2', studentVerified: false });
  });
  it('fait tourner les jetons et révoque la famille en cas de rejeu tardif', async () => {
    const s = await signUp();
    const next = await request(app).post('/api/auth/refresh').send({ refreshToken: s.refreshToken }).expect(200);
    expect(next.body.refreshToken).not.toBe(s.refreshToken);
    await request(app).post('/api/auth/refresh').send({ refreshToken: s.refreshToken }).expect(200); // réponse perdue, tolérée 30 s
    await db.update(sessions).set({ rotatedAt: new Date(Date.now() - 60_000) }).where(sql`${sessions.rotatedAt} is not null`);
    await request(app).post('/api/auth/refresh').send({ refreshToken: s.refreshToken }).expect(401);
    await request(app).post('/api/auth/refresh').send({ refreshToken: next.body.refreshToken }).expect(401);
    await request(app).get('/api/me').set('Authorization', `Bearer ${next.body.accessToken}`).expect(401);
  });
  it('la déconnexion et la suspension coupent l’accès tout de suite', async () => {
    const s = await signUp();
    await request(app).post('/api/auth/logout').send({ refreshToken: s.refreshToken }).expect(204);
    await request(app).get('/api/me').set(...s.auth).expect(401);
    const t = await signUp();
    await db.update(users).set({ suspendedAt: new Date() }).where(eq(users.id, t.user.id));
    await request(app).get('/api/me').set(...t.auth).expect(401);
    await request(app).post('/api/auth/login').send({ email: t.user.email, password: PASSWORD }).expect(403);
  });
  it('refuse un jeton falsifié', async () => {
    const s = await signUp();
    const [h, p] = s.accessToken.split('.');
    await request(app).get('/api/me').set('Authorization', `Bearer ${h}.${p}.AAAA`).expect(401);
    const none = Buffer.from('{"alg":"none"}').toString('base64url');
    await request(app).get('/api/me').set('Authorization', `Bearer ${none}.${p}.`).expect(401);
  });
  it('réinitialise le mot de passe, une seule fois, et ferme les autres sessions', async () => {
    const s = await signUp();
    await request(app).post('/api/auth/forgot-password').send({ email: 'inconnu@test.fr' }).expect(202);
    await request(app).post('/api/auth/forgot-password').send({ email: s.user.email }).expect(202);
    await expect.poll(() => testOutbox.length).toBe(1);
    const code = lastCode();
    await request(app).post('/api/auth/reset-password').send({ email: s.user.email, code, password: 'nouveau-mot-de-passe' }).expect(204);
    await request(app).get('/api/me').set(...s.auth).expect(401);
    await request(app).post('/api/auth/reset-password').send({ email: s.user.email, code, password: 'encore-un-autre-mdp' }).expect(400);
    await request(app).post('/api/auth/login').send({ email: s.user.email, password: 'nouveau-mot-de-passe' }).expect(200);
  });
  it('bloque un code après cinq essais, même en parallèle', async () => {
    const s = await signUp();
    await request(app).post('/api/auth/student/request').set(...s.auth).send({ email: 'ana@etu.univ-lille.fr' }).expect(202);
    const good = lastCode();
    const bad = good === '000000' ? '000001' : '000000';
    await Promise.all(Array.from({ length: 8 }, () => request(app).post('/api/auth/student/confirm').set(...s.auth).send({ code: bad }).expect(400)));
    await request(app).post('/api/auth/student/confirm').set(...s.auth).send({ code: good }).expect(400);
  });
  it('vérifie le statut étudiant, une adresse par compte', async () => {
    const a = await signUp(); const b = await signUp();
    await request(app).post('/api/auth/student/request').set(...a.auth).send({ email: 'ana@gmail.com' }).expect(400);
    await request(app).post('/api/auth/student/request').set(...a.auth).send({ email: 'ana@etu.univ-lille.fr' }).expect(202);
    const r = await request(app).post('/api/auth/student/confirm').set(...a.auth).send({ code: lastCode() }).expect(200);
    expect(r.body.studentVerified).toBe(true);
    await request(app).post('/api/auth/student/request').set(...b.auth).send({ email: 'ana@etu.univ-lille.fr' }).expect(409);
  });
  it('change le mot de passe, exporte puis supprime le compte', async () => {
    const s = await signUp();
    await request(app).post('/api/auth/change-password').set(...s.auth).send({ currentPassword: 'faux', password: 'nouveau-mot-de-passe' }).expect(400);
    const r = await request(app).post('/api/auth/change-password').set(...s.auth).send({ currentPassword: PASSWORD, password: 'nouveau-mot-de-passe' }).expect(200);
    const auth: [string, string] = ['Authorization', `Bearer ${r.body.accessToken}`];
    await post(auth);
    const e = await request(app).get('/api/me/export').set(...auth).expect(200);
    expect(e.body.posts).toHaveLength(1);
    expect(JSON.stringify(e.body)).not.toContain('argon2');
    await request(app).delete('/api/auth/account').set(...auth).send({ password: 'faux' }).expect(400);
    await request(app).delete('/api/auth/account').set(...auth).send({ password: 'nouveau-mot-de-passe' }).expect(204);
    expect((await request(app).get('/api/community/posts').expect(200)).body.total).toBe(0);
  });
});

describe('catalogue', () => {
  it('cherche sans accents, filtre et pagine', async () => {
    await addOpportunity(); await addOpportunity({ kind: 'cours', title: 'Python' }); await addOpportunity({ title: 'Brouillon', published: false });
    const get = (q: object) => request(app).get('/api/opportunities').query(q).expect(200).then((r) => r.body);
    expect((await get({ q: 'ETUDES' })).total).toBe(1);
    expect((await get({ q: '%' })).total).toBe(0);
    expect((await get({ q: "'; drop table users; --" })).total).toBe(0);
    expect((await get({ kind: 'cours' })).items[0].title).toBe('Python');
    const p1 = await get({ limit: 1 });
    expect(p1).toMatchObject({ total: 2, nextOffset: 1 });
    expect((await get({ limit: 1, offset: 1 })).nextOffset).toBeNull();
    await request(app).get('/api/opportunities').query({ limit: 5000 }).expect(400);
  });
  it('trie par échéance en ignorant les dates passées', async () => {
    await addOpportunity({ title: 'Passée', deadline: inDays(-1) as never }); await addOpportunity({ title: 'Loin', deadline: inDays(40) as never }); await addOpportunity({ title: 'Demain', deadline: inDays(1) as never });
    const r = await request(app).get('/api/opportunities').query({ sort: 'echeance' }).expect(200);
    expect(r.body.items.map((o: { title: string }) => o.title)).toEqual(['Demain', 'Loin']);
  });
  it('enregistre par utilisateur et relie chaque fiche à la bonne démarche', async () => {
    const a = await signUp(); const b = await signUp();
    const o = await addOpportunity(); const other = await addOpportunity();
    await request(app).put(`/api/opportunities/${o.id}/save`).expect(401);
    await request(app).put(`/api/opportunities/${o.id}/save`).set(...a.auth).expect(204);
    await request(app).put(`/api/opportunities/${o.id}/save`).set(...a.auth).expect(204);
    const app1 = await request(app).post('/api/me/applications').set(...a.auth).send({ opportunityId: o.id }).expect(201);
    const seen = (await request(app).get(`/api/opportunities/${o.id}`).set(...a.auth).expect(200)).body;
    expect(seen).toMatchObject({ saved: true, applicationId: app1.body.id });
    const list = (await request(app).get('/api/opportunities').set(...a.auth).expect(200)).body.items;
    expect(list.find((x: { id: string }) => x.id === other.id)).toMatchObject({ saved: false, applicationId: null });
    expect((await request(app).get(`/api/opportunities/${o.id}`).set(...b.auth).expect(200)).body).toMatchObject({ saved: false, applicationId: null });
    expect((await request(app).get('/api/saved').set(...a.auth).expect(200)).body.opportunities).toHaveLength(1);
  });
  it('masque les bons plans expirés', async () => {
    const base = { category: 'tech' as const, title: 'Offre', company: 'X', summary: 'Une offre test', url: 'https://example.org', offerLabel: '-10 %' };
    await db.insert(deals).values([{ ...base, slug: 'a' }, { ...base, slug: 'b', validUntil: inDays(-1) as never }, { ...base, slug: 'c', validUntil: inDays(0) as never }]);
    expect((await request(app).get('/api/deals').expect(200)).body.total).toBe(2);
  });
  it('importe les restaurants Crous et les trie par distance', async () => {
    const rows = parseCrous([
      { id: 'r1', title: 'RU Bullier', lat: 48.84, lon: 2.337, zone: 'Paris', contact: '<h2>RU Bullier</h2> 39 avenue Georges Bernanos' },
      { id: 'r2', title: 'RU Mabillon', lat: '48.852', lon: '2.335', zone: 'Paris', contact: null },
      { id: 'r3', title: 'RU Lyon', lat: 45.76, lon: 4.83 }, { id: 'x', title: 'Sans position' }, { id: 'y', title: 'Zéro', lat: 0, lon: 0 },
    ]);
    expect(rows).toHaveLength(3);
    expect(rows[0]!.address).toBe('39 avenue Georges Bernanos');
    await expect(saveCrous(rows)).rejects.toThrow('annulé');
    await saveCrous(rows, 1);
    const r = await request(app).post('/api/places/nearby').send({ lat: 48.8415, lng: 2.337 }).expect(200);
    expect(r.body.map((p: { name: string }) => p.name)).toEqual(['RU Bullier', 'RU Mabillon']);
    await request(app).post('/api/places/nearby').send({ lat: 200, lng: 0 }).expect(400);
    expect(await db.select().from(places)).toHaveLength(3);
  });
});

describe('démarches et rappels', () => {
  it('un utilisateur ne voit ni ne modifie la démarche d’un autre', async () => {
    const a = await signUp(); const b = await signUp(); const o = await addOpportunity();
    const { body } = await request(app).post('/api/me/applications').set(...a.auth).send({ opportunityId: o.id }).expect(201);
    expect(body.documents).toEqual([{ label: 'RIB', done: false }]);
    const again = await request(app).post('/api/me/applications').set(...a.auth).send({ opportunityId: o.id }).expect(201);
    expect(again.body.id).toBe(body.id);
    await request(app).get(`/api/me/applications/${body.id}`).set(...b.auth).expect(404);
    await request(app).patch(`/api/me/applications/${body.id}`).set(...b.auth).send({ status: 'accepte' }).expect(404);
    await request(app).delete(`/api/me/applications/${body.id}`).set(...b.auth).expect(204);
    const r = await request(app).patch(`/api/me/applications/${body.id}`).set(...a.auth).send({ status: 'envoye', documents: [{ label: 'RIB', done: true }] }).expect(200);
    expect(r.body).toMatchObject({ status: 'envoye', documents: [{ done: true }] });
  });
  it('rappelle à J-14, J-3 et J, une seule fois, et respecte les préférences', async () => {
    const a = await signUp(); const off = await signUp();
    await request(app).patch('/api/me').set(...off.auth).send({ notifyDeadlines: false }).expect(200);
    for (const d of [14, 10, 3, 0]) {
      const o = await addOpportunity({ deadline: inDays(d) as never });
      for (const u of [a, off]) await request(app).put(`/api/opportunities/${o.id}/save`).set(...u.auth).expect(204);
      // Enregistrée ET suivie : un seul rappel.
      if (d === 3) await request(app).post('/api/me/applications').set(...a.auth).send({ opportunityId: o.id }).expect(201);
    }
    expect(await sendDeadlineReminders()).toBe(3);
    expect(await sendDeadlineReminders()).toBe(0);
    const list = await db.select().from(notifications);
    expect(list.every((x) => x.userId === a.user.id)).toBe(true);
    expect(list.map((x) => x.body).sort()).toEqual(['Date limite aujourd’hui.', 'Date limite dans 14 jours.', 'Date limite dans 3 jours.']);
    const r = await request(app).get('/api/me/notifications').set(...a.auth).expect(200);
    expect(r.body.unread).toBe(3);
    await request(app).post('/api/me/notifications/read').set(...a.auth).expect(204);
    expect((await request(app).get('/api/me/badges').set(...a.auth).expect(200)).body).toEqual({ notifications: 0, messages: 0 });
  });
});

describe('communauté et messages', () => {
  it('publie, aime une seule fois, commente et prévient l’auteur', async () => {
    const a = await signUp('Ana'); const b = await signUp('Bob');
    const p = await post(a.auth);
    for (let i = 0; i < 2; i++) await request(app).put(`/api/community/posts/${p.id}/like`).set(...b.auth).expect(204);
    await request(app).post(`/api/community/posts/${p.id}/comments`).set(...b.auth).send({ body: 'Bonne idée' }).expect(201);
    await request(app).post(`/api/community/posts/${p.id}/comments`).set(...a.auth).send({ body: 'Merci' }).expect(201);
    const r = await request(app).get(`/api/community/posts/${p.id}`).set(...b.auth).expect(200);
    expect(r.body.post).toMatchObject({ likes: 1, liked: true, comments: 2, mine: false });
    expect(r.body.post.author).not.toHaveProperty('email');
    const notes = await db.select().from(notifications);
    expect(notes).toHaveLength(1);
    expect(notes[0]).toMatchObject({ userId: a.user.id, title: 'Bob vous a répondu' });
    await request(app).delete(`/api/community/posts/${p.id}`).set(...b.auth).expect(404);
    await request(app).delete(`/api/community/posts/${p.id}`).set(...a.auth).expect(204);
  });
  it('le blocage masque dans les deux sens et coupe les messages', async () => {
    const a = await signUp('Ana', true); const b = await signUp('Bob', true);
    const p = await post(a.auth);
    const c = await request(app).put(`/api/community/conversations/with/${a.user.id}`).set(...b.auth).expect(201);
    await request(app).put(`/api/community/blocks/${b.user.id}`).set(...a.auth).expect(204);
    await request(app).get(`/api/community/posts/${p.id}`).set(...b.auth).expect(404);
    await request(app).post(`/api/community/conversations/${c.body.id}/messages`).set(...b.auth).send({ body: 'Coucou' }).expect(403);
    await request(app).put(`/api/community/conversations/with/${a.user.id}`).set(...b.auth).expect(404);
    await request(app).delete(`/api/community/blocks/${b.user.id}`).set(...a.auth).expect(204);
    await request(app).get(`/api/community/posts/${p.id}`).set(...b.auth).expect(200);
  });
  it('réserve le premier message aux étudiants vérifiés et garde les conversations privées', async () => {
    const a = await signUp('Ana', true); const b = await signUp('Bob'); const c = await signUp('Zoé', true);
    await request(app).put(`/api/community/conversations/with/${a.user.id}`).set(...b.auth).expect(403);
    const { body: conv } = await request(app).put(`/api/community/conversations/with/${b.user.id}`).set(...a.auth).expect(201);
    await request(app).post(`/api/community/conversations/${conv.id}/messages`).set(...a.auth).send({ body: 'Salut' }).expect(201);
    expect((await request(app).put(`/api/community/conversations/with/${a.user.id}`).set(...b.auth).expect(200)).body.id).toBe(conv.id);
    expect((await request(app).get('/api/me/badges').set(...b.auth).expect(200)).body.messages).toBe(1);
    expect((await request(app).get('/api/community/conversations').set(...b.auth).expect(200)).body[0]).toMatchObject({ unread: 1, lastMessage: 'Salut', with: { name: 'Ana' } });
    await request(app).get(`/api/community/conversations/${conv.id}`).set(...c.auth).expect(404);
    await request(app).post(`/api/community/conversations/${conv.id}/messages`).set(...c.auth).send({ body: 'Intrus' }).expect(404);
    const read = await request(app).get(`/api/community/conversations/${conv.id}`).set(...b.auth).expect(200);
    expect(read.body.messages[0]).toMatchObject({ body: 'Salut', mine: false });
    expect((await request(app).get('/api/me/badges').set(...b.auth).expect(200)).body.messages).toBe(0);
  });
  it('masque après trois signalements distincts, puis la modération décide', async () => {
    const author = await signUp('Troll'); const p = await post(author.auth, 'Envoyez-moi vos codes bancaires');
    const report = (auth: [string, string]) => request(app).post('/api/community/reports').set(...auth).send({ targetType: 'post', targetId: p.id, reason: 'arnaque' }).expect(202);
    const first = await signUp();
    await report(first.auth); await report(first.auth); await report((await signUp()).auth);
    await request(app).get(`/api/community/posts/${p.id}`).expect(200);
    await report((await signUp()).auth);
    await request(app).get(`/api/community/posts/${p.id}`).expect(404);
    await request(app).get('/api/admin/reports').set(...author.auth).expect(403);
    const mod = await signUp('Modo');
    await db.update(users).set({ role: 'moderator' }).where(eq(users.id, mod.user.id));
    const list = await request(app).get('/api/admin/reports').set(...mod.auth).expect(200);
    expect(list.body).toHaveLength(1);
    expect(list.body[0]).toMatchObject({ count: 3, reason: 'arnaque', authorName: 'Troll' });
    await request(app).post(`/api/admin/reports/${list.body[0].id}/resolve`).set(...mod.auth).send({ action: 'suspendre' }).expect(204);
    await request(app).get('/api/me').set(...author.auth).expect(401);
    expect((await request(app).get('/api/admin/reports').set(...mod.auth).expect(200)).body).toHaveLength(0);
    await request(app).get('/api/admin/catalog/stale').set(...mod.auth).expect(403);
  });
  it('l’admin ajoute une fiche, en https seulement', async () => {
    const admin = await signUp('Chef');
    await db.update(users).set({ role: 'admin' }).where(eq(users.id, admin.user.id));
    const fiche = { kind: 'aide', title: 'Nouvelle aide', summary: 'Une aide régionale', provider: 'Région', url: 'https://example.org' };
    await request(app).post('/api/admin/catalog/opportunities').set(...admin.auth).send({ ...fiche, url: 'javascript:alert(1)' }).expect(400);
    const { body } = await request(app).post('/api/admin/catalog/opportunities').set(...admin.auth).send(fiche).expect(201);
    await request(app).get(`/api/opportunities/${body.id}`).expect(200);
    await request(app).post(`/api/admin/catalog/opportunities/${body.id}/unpublish`).set(...admin.auth).expect(204);
    await request(app).get(`/api/opportunities/${body.id}`).expect(404);
  });
});

describe('monde et langues', () => {
  it('montre les fiches du pays et du monde, pas celles des autres', async () => {
    await addOpportunity({ title: 'Mondiale' }); await addOpportunity({ title: 'Marocaine', countries: ['MA'] }); await addOpportunity({ title: 'Kényane', countries: ['KE'] });
    const titles = async (q: object) => (await request(app).get('/api/opportunities').query(q).expect(200)).body.items.map((o: { title: string }) => o.title);
    expect(await titles({ country: 'MA' })).toEqual(['Marocaine', 'Mondiale']);
    expect(await titles({})).toEqual(['Mondiale']);
    expect(await titles({ q: 'kenyane' })).toEqual(['Kényane']);
    await request(app).get('/api/opportunities').query({ country: 'ZZ' }).expect(400);
  });
  it('sert la langue demandée et retombe sur l’original', async () => {
    const o = await addOpportunity({ en: { title: 'Study grant', documents: ['Bank details'] } });
    const get = (lang: string) => request(app).get(`/api/opportunities/${o.id}`).set('Accept-Language', lang).expect(200).then((r) => r.body);
    expect(await get('en')).toMatchObject({ title: 'Study grant', summary: 'Une aide pour étudier', documents: ['Bank details'], steps: [], amountLabel: null });
    expect(await get('fr-FR')).toMatchObject({ title: 'Bourse d’études', documents: ['RIB'] });
    expect((await get('ja')).title).toBe('Study grant');
    expect((await request(app).get('/api/opportunities').query({ q: 'study' }).expect(200)).body.total).toBe(1);
    const s = await signUp();
    const a = await request(app).post('/api/me/applications').set(...s.auth).set('Accept-Language', 'en').send({ opportunityId: o.id }).expect(201);
    expect(a.body).toMatchObject({ documents: [{ label: 'Bank details' }], opportunity: { title: 'Study grant' } });
  });
  it('écrit les rappels et les emails dans la langue de chacun', async () => {
    const s = await signUp();
    await request(app).patch('/api/me').set(...s.auth).send({ lang: 'en', country: 'NG' }).expect(200);
    await request(app).patch('/api/me').set(...s.auth).send({ country: 'XX' }).expect(400);
    const o = await addOpportunity({ deadline: inDays(3) as never, en: { title: 'Study grant' } });
    await request(app).put(`/api/opportunities/${o.id}/save`).set(...s.auth).expect(204);
    await sendDeadlineReminders();
    expect((await db.select().from(notifications))[0]).toMatchObject({ title: 'Study grant', body: 'Deadline in 3 days.' });
    await request(app).post('/api/auth/student/request').set(...s.auth).send({ email: 'a@unilag.edu.ng' }).expect(202);
    expect(testOutbox.at(-1)!.subject).toBe('Verify your student status');
  });
  it('filtre le forum par pays', async () => {
    const s = await signUp(); await post(s.auth);
    await request(app).patch('/api/me').set(...s.auth).send({ country: 'NG' }).expect(200); await post(s.auth);
    const total = async (q: object) => (await request(app).get('/api/community/posts').query(q).expect(200)).body.total;
    expect([await total({}), await total({ country: 'NG' }), await total({ country: 'FR' })]).toEqual([2, 1, 0]);
  });
  it('reconnaît les universités du monde sans se faire tromper', () => {
    for (const ok of ['uir.ac.ma', 'etu.uir.ac.ma', 'um6p.ma', 'unilag.edu.ng', 'ox.ac.uk', 'student.tum.de', 'uu.nl', 'u-tokyo.ac.jp', 'usp.br', 'etu.univ-lyon1.fr', 'etu.sorbonne-universite.fr', 'mit.edu', 'iitb.ac.in', 'uct.ac.za']) expect(isAcademicEmail(`a@${ok}`), ok).toBe(true);
    for (const ko of ['gmail.com', 'etu.mon-site.fr', 'univ-lille.fr.evil.com', 'mit.edu.evil.com', 'ac.ma', 'edu.ng', 'monac.ma', 'fr', 'notmit.com']) expect(isAcademicEmail(`a@${ko}`), ko).toBe(false);
  });
});

describe('robustesse', () => {
  it('répond proprement aux entrées malformées', async () => {
    await request(app).get('/api/opportunities/pas-un-uuid').expect(404);
    await request(app).post('/api/auth/login').set('content-type', 'application/json').send('{oops').expect(400);
    await request(app).post('/api/auth/login').send({ email: { $ne: null }, password: ['x'] }).expect(400);
    await request(app).post('/api/auth/register').send({ email: 'z@test.fr', password: PASSWORD, name: 'x'.repeat(200_000) }).expect(413);
    await request(app).get('/api/inconnu').expect(404);
    const s = await signUp();
    await request(app).post('/api/community/posts').set(...s.auth).send({ topic: 'aides', body: 'Avec un octet nul \u0000 dedans' }).expect(400);
  });
  it('limite les tentatives de connexion', async () => {
    const limited = createApp();
    const codes: number[] = [];
    for (let i = 0; i < 12; i++) codes.push((await request(limited).post('/api/auth/login').send({ email: 'a@test.fr', password: 'x' })).status);
    expect(codes.slice(0, 10).every((c) => c === 401)).toBe(true);
    expect(codes.at(-1)).toBe(429);
    // Un autre étudiant sur le même Wi-Fi n'est pas bloqué.
    await request(limited).post('/api/auth/login').send({ email: 'b@test.fr', password: 'x' }).expect(401);
  });
});
