import {
  changePasswordSchema, deleteAccountSchema, forgotSchema, loginSchema, refreshSchema, registerSchema,
  resetSchema, studentCodeSchema, studentEmailSchema,
} from '@educonnect/core';
import { and, eq, ne } from 'drizzle-orm';
import { Router } from 'express';
import { db, users } from '../db';
import {
  checkPassword, closeAllSessions, closeSession, consumeCode, createCode, hashPassword, openSession, requireUser, rotateSession, toMe,
} from '../lib/auth';
import { isAcademicEmail } from '../lib/academic';
import { translator, tr } from '@educonnect/core';
import { HttpError, parse } from '../lib/http';
import { sendMail } from '../lib/mail';

export const authRouter: Router = Router();

const isDuplicate = (error: unknown): boolean => {
  const e = error as { code?: string; cause?: { code?: string } };
  return e?.code === '23505' || e?.cause?.code === '23505';
};

authRouter.post('/register', async (req, res) => {
  const { email, password, name, country, lang } = parse(registerSchema, req.body);
  const passwordHash = await hashPassword(password);
  const [user] = await db.insert(users).values({ email, passwordHash, name, country, lang }).onConflictDoNothing().returning();
  if (!user) throw new HttpError(409, 'Un compte existe déjà avec cette adresse. Connectez-vous.', 'email_pris');
  res.status(201).json(await openSession(user));
});

authRouter.post('/login', async (req, res) => {
  const { email, password } = parse(loginSchema, req.body);
  const [user] = await db.select().from(users).where(eq(users.email, email));
  if (!(await checkPassword(user, password))) throw new HttpError(401, 'Email ou mot de passe incorrect.', 'identifiants');
  if (user!.suspendedAt) throw new HttpError(403, 'Ce compte est suspendu.', 'suspendu');
  res.json(await openSession(user!));
});

authRouter.post('/refresh', async (req, res) => { res.json(await rotateSession(parse(refreshSchema, req.body).refreshToken)); });
authRouter.post('/logout', async (req, res) => { await closeSession(parse(refreshSchema, req.body).refreshToken); res.status(204).end(); });

authRouter.post('/forgot-password', async (req, res) => {
  const { email } = parse(forgotSchema, req.body);
  // La réponse part avant la recherche : ni son contenu ni sa durée ne disent si le compte existe.
  res.status(202).json({ message: 'Si un compte existe, un code vient d’être envoyé.' });
  const [user] = await db.select().from(users).where(eq(users.email, email));
  if (!user || user.suspendedAt) return;
  const code = await createCode(user.id, 'reset', email);
  const t = translator(user.lang);
  await sendMail(email, tr('Votre code EduConnect', user.lang), `${t`Votre code pour changer de mot de passe : ${code}`}\n\n${t`Il est valable 15 minutes. Si vous n’avez rien demandé, ignorez cet email.`}`);
});

authRouter.post('/reset-password', async (req, res) => {
  const { email, code, password } = parse(resetSchema, req.body);
  const [user] = await db.select().from(users).where(eq(users.email, email));
  if (!user) throw new HttpError(400, 'Code incorrect ou expiré. Demandez-en un nouveau.', 'code_invalide');
  await consumeCode(user.id, 'reset', code);
  await db.update(users).set({ passwordHash: await hashPassword(password) }).where(eq(users.id, user.id));
  await closeAllSessions(user.id);
  res.status(204).end();
});

authRouter.post('/change-password', requireUser, async (req, res) => {
  const { currentPassword, password } = parse(changePasswordSchema, req.body);
  if (!(await checkPassword(req.user, currentPassword))) throw new HttpError(400, 'Le mot de passe actuel est incorrect.', 'mot_de_passe');
  const [user] = await db.update(users).set({ passwordHash: await hashPassword(password) }).where(eq(users.id, req.user.id)).returning();
  await closeAllSessions(req.user.id);
  res.json(await openSession(user!));
});

authRouter.post('/student/request', requireUser, async (req, res) => {
  const { email } = parse(studentEmailSchema, req.body);
  if (!isAcademicEmail(email)) throw new HttpError(400, 'Cette adresse ne ressemble pas à celle d’un établissement. Écrivez-nous si c’est une erreur.', 'email_non_academique');
  const [taken] = await db.select({ id: users.id }).from(users).where(and(eq(users.studentEmail, email), ne(users.id, req.user.id)));
  if (taken) throw new HttpError(409, 'Cette adresse a déjà servi à vérifier un autre compte.', 'email_pris');
  const code = await createCode(req.user.id, 'student', email);
  const t = translator(req.user.lang);
  await sendMail(email, tr('Vérifiez votre statut étudiant', req.user.lang), `${t`Votre code EduConnect : ${code}`}\n\n${t`Il est valable 15 minutes.`}`);
  res.status(202).json({ message: 'Code envoyé.' });
});

authRouter.post('/student/confirm', requireUser, async (req, res) => {
  const { code } = parse(studentCodeSchema, req.body);
  const studentEmail = await consumeCode(req.user.id, 'student', code);
  try {
    const [user] = await db.update(users).set({ studentEmail, studentVerifiedAt: new Date() }).where(eq(users.id, req.user.id)).returning();
    res.json(toMe(user!));
  } catch (error) {
    if (isDuplicate(error)) throw new HttpError(409, 'Cette adresse a déjà servi à vérifier un autre compte.', 'email_pris');
    throw error;
  }
});

authRouter.delete('/account', requireUser, async (req, res) => {
  const { password } = parse(deleteAccountSchema, req.body);
  if (!(await checkPassword(req.user, password))) throw new HttpError(400, 'Le mot de passe est incorrect.', 'mot_de_passe');
  await db.delete(users).where(eq(users.id, req.user.id));
  res.status(204).end();
});
