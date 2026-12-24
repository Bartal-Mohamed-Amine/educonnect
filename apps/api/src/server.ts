import { createApp } from './app';
import { pool } from './db';
import { env } from './env';
import { sendDeadlineReminders } from './jobs/reminders';
import { purgeSessions } from './lib/auth';
import { log } from './lib/log';

const server = createApp().listen(env.PORT, (error?: Error) => {
  if (error) { log.fatal({ err: error }, `Impossible d'écouter sur le port ${env.PORT}`); process.exit(1); }
  log.info(`API EduConnect sur le port ${env.PORT}`);
});

async function hourly() {
  try { await purgeSessions(); const sent = await sendDeadlineReminders(); if (sent) log.info({ sent }, 'Rappels envoyés'); }
  catch (error) { log.error({ err: error }, 'Tâche horaire en échec'); }
}
const timer = setInterval(hourly, 36e5);
void hourly();

for (const signal of ['SIGTERM', 'SIGINT'] as const) process.on(signal, () => {
  clearInterval(timer);
  server.close(() => void pool.end().then(() => process.exit(0)));
  setTimeout(() => process.exit(1), 10_000).unref();
});
