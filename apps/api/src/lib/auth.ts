import { createHash, createHmac, randomBytes, randomInt, randomUUID, timingSafeEqual } from 'node:crypto';
import { hash, verify } from '@node-rs/argon2';
import type { Me, Session } from '@educonnect/core';
import { and, eq, gt, isNull, lt, sql } from 'drizzle-orm';
import type { RequestHandler } from 'express';
import { SignJWT, jwtVerify } from 'jose';
import { db, emailCodes, sessions, users } from '../db';
import { env } from '../env';
import { HttpError } from './http';
import { log } from './log';

type User = typeof users.$inferSelect;
declare global {
  // eslint-disable-next-line @typescript-eslint/no-namespace
  namespace Express { interface Request { user: User; viewerId: string | null } }
}

const SECRET = new TextEncoder().encode(env.JWT_SECRET);
const ACCESS_TTL = '15m';
const REFRESH_DAYS = 60;
const RETRY_GRACE_MS = 30_000;
const CODE_MINUTES = 15;
const MAX_ATTEMPTS = 5;

export const hashPassword = (password: string) => hash(password, { memoryCost: 19456, timeCost: 2, parallelism: 1 });
const dummyHash = hashPassword(randomBytes(16).toString('hex'));
/** Même durée que le compte existe ou non, pour ne pas révéler qui est inscrit. */
export async function checkPassword(user: User | undefined, password: string): Promise<boolean> {
  const ok = await verify(user?.passwordHash ?? (await dummyHash), password);
  return ok && user !== undefined;
}
const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

export const toMe = (u: User): Me => ({
  id: u.id, email: u.email, name: u.name, role: u.role, university: u.university, field: u.field, city: u.city, country: u.country, lang: u.lang,
  studentVerified: u.studentVerifiedAt !== null, notifyDeadlines: u.notifyDeadlines, notifyCommunity: u.notifyCommunity,
  notifyMessages: u.notifyMessages, createdAt: u.createdAt.toISOString(),
});

export async function openSession(user: User, familyId: string = randomUUID()): Promise<Session> {
  const refreshToken = randomBytes(32).toString('base64url');
  await db.insert(sessions).values({
    userId: user.id, familyId, tokenHash: sha256(refreshToken), expiresAt: new Date(Date.now() + REFRESH_DAYS * 864e5),
  });
  const accessToken = await new SignJWT({ sid: familyId })
    .setProtectedHeader({ alg: 'HS256' }).setSubject(user.id).setIssuedAt().setExpirationTime(ACCESS_TTL).sign(SECRET);
  return { user: toMe(user), accessToken, refreshToken };
}

const expired = () => new HttpError(401, 'Session expirée. Reconnectez-vous.', 'session_expiree');

export async function rotateSession(refreshToken: string): Promise<Session> {
  const tokenHash = sha256(refreshToken);
  // La mise à jour conditionnelle est atomique : deux requêtes simultanées ne peuvent pas gagner toutes les deux.
  const [row] = await db.update(sessions).set({ rotatedAt: new Date() })
    .where(and(eq(sessions.tokenHash, tokenHash), isNull(sessions.rotatedAt), gt(sessions.expiresAt, new Date()))).returning();
  let session = row;
  if (!session) {
    const [used] = await db.select().from(sessions).where(eq(sessions.tokenHash, tokenHash));
    if (!used?.rotatedAt) throw expired();
    // Réseau mobile : la réponse a pu se perdre. On tolère un nouvel essai immédiat, pas un rejeu tardif.
    if (Date.now() - used.rotatedAt.getTime() > RETRY_GRACE_MS) {
      await db.delete(sessions).where(eq(sessions.familyId, used.familyId));
      log.warn({ userId: used.userId }, 'Jeton de session rejoué : famille révoquée');
      throw expired();
    }
    session = used;
  }
  const [user] = await db.select().from(users).where(eq(users.id, session.userId));
  if (!user || user.suspendedAt) throw expired();
  return openSession(user, session.familyId);
}

export async function closeSession(refreshToken: string): Promise<void> {
  const [row] = await db.select().from(sessions).where(eq(sessions.tokenHash, sha256(refreshToken)));
  if (row) await db.delete(sessions).where(eq(sessions.familyId, row.familyId));
}
export const closeAllSessions = (userId: string) => db.delete(sessions).where(eq(sessions.userId, userId));
export const purgeSessions = () => db.delete(sessions).where(lt(sessions.expiresAt, new Date()));

async function identify(header: string | undefined): Promise<User | null> {
  const token = header?.startsWith('Bearer ') ? header.slice(7) : null;
  if (!token) return null;
  let sub: string, sid: unknown;
  try {
    const { payload } = await jwtVerify(token, SECRET, { algorithms: ['HS256'] });
    if (!payload.sub) return null;
    sub = payload.sub; sid = payload.sid;
  } catch { return null; }
  if (typeof sid !== 'string') return null;
  // La session doit encore exister : une déconnexion ou un changement de mot de passe agit tout de suite.
  const [row] = await db.select({ user: users }).from(users)
    .where(and(eq(users.id, sub), isNull(users.suspendedAt), sql`exists (select 1 from ${sessions} where ${sessions.familyId} = ${sid} and ${sessions.userId} = ${users.id})`));
  return row?.user ?? null;
}
export const requireUser: RequestHandler = async (req, _res, next) => {
  const user = await identify(req.headers.authorization);
  if (!user) throw expired();
  req.user = user; req.viewerId = user.id;
  next();
};
/** Lecture publique ; un jeton présent mais périmé renvoie 401 pour que l'app le renouvelle. */
export const optionalUser: RequestHandler = async (req, _res, next) => {
  req.viewerId = null;
  if (req.headers.authorization) {
    const user = await identify(req.headers.authorization);
    if (!user) throw expired();
    req.user = user; req.viewerId = user.id;
  }
  next();
};
export const requireRole = (...roles: User['role'][]): RequestHandler => (req, _res, next) => {
  if (!roles.includes(req.user.role)) throw new HttpError(403, 'Accès réservé à l’équipe de modération.', 'interdit');
  next();
};

const codeHash = (userId: string, code: string) => createHmac('sha256', env.JWT_SECRET).update(`${userId}:${code}`).digest('hex');
export async function createCode(userId: string, purpose: 'reset' | 'student', email: string): Promise<string> {
  const code = String(randomInt(0, 1_000_000)).padStart(6, '0');
  const row = { codeHash: codeHash(userId, code), email, attempts: 0, expiresAt: new Date(Date.now() + CODE_MINUTES * 6e4) };
  await db.insert(emailCodes).values({ userId, purpose, ...row })
    .onConflictDoUpdate({ target: [emailCodes.userId, emailCodes.purpose], set: row });
  return code;
}
/** Consomme le code et renvoie l'adresse à laquelle il a été envoyé. */
export async function consumeCode(userId: string, purpose: 'reset' | 'student', code: string): Promise<string> {
  const bad = () => new HttpError(400, 'Code incorrect ou expiré. Demandez-en un nouveau.', 'code_invalide');
  const mine = and(eq(emailCodes.userId, userId), eq(emailCodes.purpose, purpose));
  // L'essai est compté avant la comparaison, sinon des requêtes parallèles contourneraient la limite.
  const [row] = await db.update(emailCodes).set({ attempts: sql`${emailCodes.attempts} + 1` })
    .where(and(mine, lt(emailCodes.attempts, MAX_ATTEMPTS), gt(emailCodes.expiresAt, new Date()))).returning();
  if (!row || !timingSafeEqual(Buffer.from(row.codeHash), Buffer.from(codeHash(userId, code)))) throw bad();
  const gone = await db.delete(emailCodes).where(eq(emailCodes.id, row.id)).returning();
  if (!gone.length) throw bad();
  return row.email;
}
