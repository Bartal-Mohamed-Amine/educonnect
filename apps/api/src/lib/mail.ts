import nodemailer from 'nodemailer';
import { env } from '../env';
import { log } from './log';

const transport = env.SMTP_URL ? nodemailer.createTransport(env.SMTP_URL) : null;
/** Derniers emails, lisibles par les tests uniquement. */
export const testOutbox: { to: string; subject: string; text: string }[] = [];

export async function sendMail(to: string, subject: string, text: string): Promise<void> {
  if (env.NODE_ENV === 'test') { testOutbox.push({ to, subject, text }); return; }
  if (!transport) { console.log(`\n--- Email pour ${to}\n${subject}\n\n${text}\n---\n`); return; }
  try { await transport.sendMail({ from: env.MAIL_FROM, to, subject, text }); }
  catch (error) { log.error({ err: error }, 'Envoi d’email impossible'); }
}
