import compression from 'compression';
import cors from 'cors';
import { sql } from 'drizzle-orm';
import express, { type ErrorRequestHandler } from 'express';
import { ipKeyGenerator, rateLimit } from 'express-rate-limit';
import helmet from 'helmet';
import { randomUUID } from 'node:crypto';
import { db } from './db';
import { env } from './env';
import { HttpError } from './lib/http';
import { log } from './lib/log';
import { adminRouter } from './routes/admin';
import { authRouter } from './routes/auth';
import { catalogRouter } from './routes/catalog';
import { communityRouter } from './routes/community';
import { meRouter } from './routes/me';

/**
 * Un campus entier partage souvent une seule adresse IP. Les limites strictes visent donc un compte
 * (IP + email), et celles par IP restent larges.
 */
const limit = (minutes: number, max: number, options: { onlyFailures?: boolean; perEmail?: boolean } = {}) => rateLimit({
  windowMs: minutes * 6e4, limit: max, standardHeaders: 'draft-8', legacyHeaders: false, skipSuccessfulRequests: options.onlyFailures ?? false,
  keyGenerator: (req) => {
    const ip = ipKeyGenerator(req.ip ?? '');
    const email: unknown = req.body?.email;
    return options.perEmail && typeof email === 'string' ? `${ip}|${email.trim().toLowerCase().slice(0, 254)}` : ip;
  },
  message: { error: 'Trop de tentatives. Réessayez dans quelques minutes.', code: 'trop_de_requetes' },
});

export function createApp(options: { rateLimits?: boolean } = {}) {
  const app = express();
  app.set('trust proxy', env.TRUST_PROXY);
  app.disable('x-powered-by');
  app.use(helmet());
  app.use(cors({ origin: env.CORS_ORIGINS.split(',').map((o) => o.trim()).filter(Boolean) }));
  app.use(compression());
  app.use(express.json({ limit: '100kb' }));

  app.get('/health', async (_req, res) => { await db.execute(sql`select 1`); res.json({ status: 'ok' }); });

  if (options.rateLimits !== false) {
    app.use('/api', limit(1, 1500));
    const guess = ['/api/auth/login', '/api/auth/reset-password'];
    app.use(guess, limit(15, 10, { onlyFailures: true, perEmail: true }), limit(15, 150, { onlyFailures: true }));
    app.use('/api/auth/student/confirm', limit(15, 60, { onlyFailures: true }));
    app.use('/api/auth/register', limit(60, 100));
    app.use(['/api/auth/forgot-password', '/api/auth/student/request'], limit(60, 5, { perEmail: true }), limit(60, 60));
    const writes = limit(10, 400);
    app.use('/api/community', (req, res, next) => (req.method === 'POST' ? writes(req, res, next) : next()));
  }

  app.use('/api/auth', authRouter);
  app.use('/api/me', meRouter);
  app.use('/api/community', communityRouter);
  app.use('/api/admin', adminRouter);
  app.use('/api', catalogRouter);

  app.use((_req, _res, next) => next(new HttpError(404, 'Route inconnue.', 'introuvable')));
  const onError: ErrorRequestHandler = (error, req, res, next) => {
    if (res.headersSent) { log.error({ err: error, path: req.path }, 'Erreur après réponse'); return void next; }
    if (error instanceof HttpError) { res.status(error.status).json({ error: error.message, code: error.code }); return; }
    if (error?.type === 'entity.parse.failed') { res.status(400).json({ error: 'JSON invalide.', code: 'validation' }); return; }
    if (error?.type === 'entity.too.large') { res.status(413).json({ error: 'Contenu trop volumineux.', code: 'validation' }); return; }
    const id = randomUUID();
    log.error({ err: error, id, method: req.method, path: req.path }, 'Erreur interne');
    res.status(500).json({ error: 'Une erreur est survenue de notre côté. Réessayez.', code: 'interne', id });
  };
  app.use(onError);
  return app;
}
