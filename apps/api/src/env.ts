import { z } from 'zod';

try { process.loadEnvFile(); } catch { /* pas de .env : on utilise l'environnement */ }

const schema = z.object({
  NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
  DATABASE_URL: z.string().min(1),
  JWT_SECRET: z.string().min(32, '32 caractères minimum (openssl rand -base64 48)'),
  PORT: z.coerce.number().default(3001),
  CORS_ORIGINS: z.string().default('http://localhost:8081'),
  TRUST_PROXY: z.coerce.number().int().min(0).default(0),
  SMTP_URL: z.string().optional().transform((v) => v || undefined),
  MAIL_FROM: z.string().default('EduConnect <no-reply@example.com>'),
}).refine((e) => e.NODE_ENV !== 'production' || e.SMTP_URL, { path: ['SMTP_URL'], message: 'obligatoire en production' });

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error('Configuration invalide :');
  for (const issue of parsed.error.issues) console.error(`  ${issue.path.join('.')} : ${issue.message}`);
  process.exit(1);
}
export const env = parsed.data;
