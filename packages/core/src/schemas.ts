import { z } from 'zod';
import { isCountry } from './countries';
import { LANGS } from './i18n';

export const OPPORTUNITY_KINDS = ['aide', 'cours', 'certification', 'logiciel'] as const;
export type OpportunityKind = (typeof OPPORTUNITY_KINDS)[number];
export const KIND_LABEL: Record<OpportunityKind, string> = {
  aide: 'Aides', cours: 'Cours', certification: 'Certifications', logiciel: 'Logiciels',
};

export const DEAL_CATEGORIES = ['repas', 'transport', 'logement', 'culture', 'tech', 'telecom'] as const;
export type DealCategory = (typeof DEAL_CATEGORIES)[number];
export const DEAL_LABEL: Record<DealCategory, string> = {
  repas: 'Repas', transport: 'Transport', logement: 'Logement', culture: 'Culture', tech: 'Tech', telecom: 'Téléphone',
};

export const TOPICS = ['aides', 'logement', 'etudes', 'stage', 'bons_plans', 'vie_etudiante'] as const;
export type Topic = (typeof TOPICS)[number];
export const TOPIC_LABEL: Record<Topic, string> = {
  aides: 'Aides et bourses', logement: 'Logement', etudes: 'Études', stage: 'Stages et emploi',
  bons_plans: 'Bons plans', vie_etudiante: 'Vie étudiante',
};

export const APPLICATION_STATUSES = ['a_faire', 'envoye', 'accepte', 'refuse'] as const;
export type ApplicationStatus = (typeof APPLICATION_STATUSES)[number];
export const STATUS_LABEL: Record<ApplicationStatus, string> = {
  a_faire: 'À préparer', envoye: 'Envoyé', accepte: 'Accepté', refuse: 'Refusé',
};

export const REPORT_REASONS = ['arnaque', 'harcelement', 'haine', 'spam', 'autre'] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];
export const REPORT_LABEL: Record<ReportReason, string> = {
  arnaque: 'Arnaque ou fausse annonce', harcelement: 'Harcèlement', haine: 'Propos haineux',
  spam: 'Publicité ou spam', autre: 'Autre problème',
};

const COMMON_PASSWORDS = new Set([
  'motdepasse', 'motdepasse1', 'motdepasse123', 'password12', 'password123', 'azertyuiop', 'qwertyuiop',
  '1234567890', '0123456789', 'educonnect', 'educonnect1', 'iloveyou12', 'azerty1234', 'azerty12345',
]);

const email = z.string().trim().toLowerCase().pipe(z.email('Adresse email invalide.')).refine((v) => v.length <= 254, 'Adresse trop longue.');
export const passwordSchema = z
  .string()
  .min(10, 'Le mot de passe doit faire au moins 10 caractères.')
  .max(128, 'Le mot de passe est trop long.')
  .refine((v) => !COMMON_PASSWORDS.has(v.toLowerCase()), 'Ce mot de passe est trop courant.');
export const langSchema = z.enum(LANGS);
const country = z.string().refine(isCountry, 'Pays inconnu.');
const name = z.string().trim().min(2, 'Indiquez votre prénom ou un pseudo.').max(60);
const optionalText = (max: number) => z.string().trim().max(max).transform((v) => v || null).nullable();
const code = z.string().trim().regex(/^\d{6}$/, 'Le code contient 6 chiffres.');

export const registerSchema = z.object({ email, password: passwordSchema, name, country: country.nullable().default(null), lang: langSchema.default('en') });
export const loginSchema = z.object({ email, password: z.string().min(1, 'Entrez votre mot de passe.').max(128) });
export const refreshSchema = z.object({ refreshToken: z.string().min(20).max(200) });
export const forgotSchema = z.object({ email });
export const resetSchema = z.object({ email, code, password: passwordSchema });
export const changePasswordSchema = z.object({ currentPassword: z.string().min(1).max(128), password: passwordSchema });
export const deleteAccountSchema = z.object({ password: z.string().min(1).max(128) });
export const studentEmailSchema = z.object({ email });
export const studentCodeSchema = z.object({ code });

export const profileSchema = z
  .object({
    name, university: optionalText(120), field: optionalText(120), city: optionalText(80), country: country.nullable(), lang: langSchema,
    notifyDeadlines: z.boolean(), notifyCommunity: z.boolean(), notifyMessages: z.boolean(),
  })
  .partial();
export const pushTokenSchema = z.object({ token: z.string().regex(/^Expo(nent)?PushToken\[[\w-]{10,}\]$/) });

export const pageSchema = z.object({
  offset: z.coerce.number().int().min(0).max(10_000).default(0),
  limit: z.coerce.number().int().min(1).max(50).default(20),
});
const search = z.string().trim().max(80).optional();
export const opportunityQuery = pageSchema.extend({
  kind: z.enum(OPPORTUNITY_KINDS).optional(), q: search, country: country.optional(),
  sort: z.enum(['recommande', 'echeance', 'recent']).default('recommande'),
});
export const dealQuery = pageSchema.extend({ category: z.enum(DEAL_CATEGORIES).optional(), q: search, country: country.optional() });
export const nearbyQuery = z.object({
  lat: z.coerce.number().min(-90).max(90), lng: z.coerce.number().min(-180).max(180),
  radiusKm: z.coerce.number().min(0.5).max(50).default(5),
});

export const applicationCreate = z.object({ opportunityId: z.uuid() });
const isoDate = z.iso.date();
export const applicationPatch = z
  .object({
    status: z.enum(APPLICATION_STATUSES), notes: z.string().max(2000), dueOn: isoDate.nullable(),
    documents: z.array(z.object({ label: z.string().trim().min(1).max(160), done: z.boolean() })).max(30),
  })
  .partial();

export const postCreate = z.object({
  topic: z.enum(TOPICS),
  body: z.string().trim().min(10, 'Écrivez au moins une phrase.').max(3000, 'Message trop long.'),
});
export const postQuery = pageSchema.extend({ topic: z.enum(TOPICS).optional(), q: search, country: country.optional() });
export const commentCreate = z.object({ body: z.string().trim().min(1, 'Écrivez un commentaire.').max(1500) });
export const messageCreate = z.object({ body: z.string().trim().min(1, 'Écrivez un message.').max(2000) });
export const reportCreate = z.object({
  targetType: z.enum(['post', 'comment', 'user']), targetId: z.uuid(),
  reason: z.enum(REPORT_REASONS), details: z.string().trim().max(500).default(''),
});

const httpsUrl = z.url({ protocol: /^https$/, message: 'Le lien doit commencer par https://' }).max(500);
export const opportunityInput = z.object({
  kind: z.enum(OPPORTUNITY_KINDS), title: z.string().trim().min(3).max(140), summary: z.string().trim().min(10).max(300),
  body: z.string().trim().max(5000).default(''), provider: z.string().trim().min(2).max(100), url: httpsUrl,
  amountLabel: z.string().trim().max(80).nullable().default(null), deadline: isoDate.nullable().default(null),
  deadlineNote: z.string().trim().max(200).nullable().default(null),
  steps: z.array(z.string().trim().min(1).max(300)).max(12).default([]),
  documents: z.array(z.string().trim().min(1).max(160)).max(20).default([]),
  tags: z.array(z.string().trim().min(1).max(30)).max(10).default([]), countries: z.array(country).max(60).default([]), published: z.boolean().default(true),
});
export const dealInput = z.object({
  category: z.enum(DEAL_CATEGORIES), title: z.string().trim().min(3).max(140), company: z.string().trim().min(2).max(100),
  summary: z.string().trim().min(10).max(400), url: httpsUrl, offerLabel: z.string().trim().min(1).max(40),
  priceCents: z.number().int().min(0).nullable().default(null), regularPriceCents: z.number().int().min(0).nullable().default(null),
  conditions: z.array(z.string().trim().min(1).max(200)).max(10).default([]),
  validUntil: isoDate.nullable().default(null), countries: z.array(country).max(60).default([]), published: z.boolean().default(true),
});

/** Distance à vol d’oiseau, en kilomètres. */
export function distanceKm(a: { lat: number; lng: number }, b: { lat: number; lng: number }): number {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2
    + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lng - a.lng) * rad) / 2) ** 2;
  return 12742 * Math.asin(Math.min(1, Math.sqrt(h)));
}
