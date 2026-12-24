import { langSchema, type Lang } from '@educonnect/core';
import type { Request, RequestHandler } from 'express';
import type { z } from 'zod';

export class HttpError extends Error {
  constructor(readonly status: number, message: string, readonly code = 'erreur') { super(message); }
}
export const notFound = () => new HttpError(404, 'Introuvable. Ce contenu a peut-être été supprimé.', 'introuvable');

export function parse<S extends z.ZodType>(schema: S, value: unknown): z.output<S> {
  // PostgreSQL refuse l'octet nul dans du texte : on répond 400 plutôt que 500.
  if (JSON.stringify(value ?? null).includes('\\u0000')) throw new HttpError(400, 'Caractère non autorisé.', 'validation');
  const result = schema.safeParse(value);
  if (!result.success) throw new HttpError(400, result.error.issues[0]?.message ?? 'Données invalides.', 'validation');
  return result.data;
}
const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;
export const uuidParams: RequestHandler = (req, _res, next) => {
  for (const value of Object.values(req.params)) if (typeof value !== 'string' || !UUID.test(value)) throw notFound();
  next();
};
export const page = <T>(items: T[], total: number, q: { offset: number; limit: number }) => ({
  items, total, nextOffset: q.offset + items.length < total && items.length ? q.offset + items.length : null,
});
/** Neutralise les jokers de LIKE dans une recherche saisie par l'utilisateur. */
export const likePattern = (q: string) => `%${q.replace(/[\\%_]/g, '\\$&')}%`;
/** Langue demandée par l'app (Accept-Language: en). */
export const langOf = (req: Request): Lang => langSchema.catch('en').parse(req.headers['accept-language']?.slice(0, 2).toLowerCase());
