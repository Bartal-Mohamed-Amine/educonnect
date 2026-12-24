import { eq, inArray } from 'drizzle-orm';
import { db, notifications, pushTokens } from '../db';
import { env } from '../env';
import { log } from './log';

type New = Pick<typeof notifications.$inferInsert, 'userId' | 'type' | 'title' | 'body' | 'link' | 'dedupeKey'>;

/** Enregistre la notification puis tente le push. Renvoie false si elle existait déjà. */
export async function notify(input: New): Promise<boolean> {
  const [row] = await db.insert(notifications).values(input).onConflictDoNothing({ target: notifications.dedupeKey }).returning();
  if (!row) return false;
  if (env.NODE_ENV !== 'test') void push(input).catch((error) => log.warn({ err: error }, 'Push non envoyé'));
  return true;
}

async function push(n: New): Promise<void> {
  const tokens = (await db.select().from(pushTokens).where(eq(pushTokens.userId, n.userId))).map((t) => t.token);
  if (!tokens.length) return;
  const response = await fetch('https://exp.host/--/api/v2/push/send', {
    method: 'POST', headers: { 'content-type': 'application/json' }, signal: AbortSignal.timeout(10_000),
    body: JSON.stringify(tokens.map((to) => ({ to, title: n.title, body: n.body, sound: 'default', data: { link: n.link } }))),
  });
  if (!response.ok) throw new Error(`Expo a répondu ${response.status}`);
  const { data } = (await response.json()) as { data: { status: string; details?: { error?: string } }[] };
  const dead = tokens.filter((_, i) => data[i]?.details?.error === 'DeviceNotRegistered');
  if (dead.length) await db.delete(pushTokens).where(inArray(pushTokens.token, dead));
}
