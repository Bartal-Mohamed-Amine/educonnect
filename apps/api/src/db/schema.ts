import type { ApplicationStatus, DealCategory, OpportunityKind, ReportReason, Topic } from '@educonnect/core';
import type { Lang } from '@educonnect/core';
import { sql } from 'drizzle-orm';
import {
  boolean, check, date, doublePrecision, index, integer, jsonb, pgTable, primaryKey, text, timestamp, unique, uniqueIndex, uuid,
} from 'drizzle-orm/pg-core';

const id = () => uuid('id').primaryKey().defaultRandom();
const createdAt = () => timestamp('created_at', { withTimezone: true }).notNull().defaultNow();
const ts = (name: string) => timestamp(name, { withTimezone: true });

export const users = pgTable('users', {
  id: id(),
  email: text('email').notNull().unique(),
  passwordHash: text('password_hash').notNull(),
  name: text('name').notNull(),
  role: text('role').$type<'student' | 'moderator' | 'admin'>().notNull().default('student'),
  university: text('university'), field: text('field'), city: text('city'),
  country: text('country'), lang: text('lang').$type<Lang>().notNull().default('en'),
  studentEmail: text('student_email').unique(),
  studentVerifiedAt: ts('student_verified_at'),
  notifyDeadlines: boolean('notify_deadlines').notNull().default(true),
  notifyCommunity: boolean('notify_community').notNull().default(true),
  notifyMessages: boolean('notify_messages').notNull().default(true),
  suspendedAt: ts('suspended_at'),
  createdAt: createdAt(),
}, (t) => [check('users_role', sql`${t.role} in ('student','moderator','admin')`)]);

export const sessions = pgTable('sessions', {
  id: id(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  /** Tous les jetons issus d'une même connexion partagent la famille : un rejeu les révoque tous. */
  familyId: uuid('family_id').notNull(),
  tokenHash: text('token_hash').notNull().unique(),
  expiresAt: ts('expires_at').notNull(),
  rotatedAt: ts('rotated_at'),
  createdAt: createdAt(),
}, (t) => [index('sessions_family').on(t.familyId), index('sessions_user').on(t.userId)]);

export const emailCodes = pgTable('email_codes', {
  id: id(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  purpose: text('purpose').$type<'reset' | 'student'>().notNull(),
  email: text('email').notNull(),
  codeHash: text('code_hash').notNull(),
  attempts: integer('attempts').notNull().default(0),
  expiresAt: ts('expires_at').notNull(),
}, (t) => [unique('email_codes_one').on(t.userId, t.purpose)]);

/** Traduction anglaise d'une fiche. Le texte des colonnes est en français, ou dans la langue de saisie s'il n'y a pas de traduction. */
export interface Translation {
  title?: string; summary?: string; body?: string; provider?: string; amountLabel?: string; deadlineNote?: string;
  steps?: string[]; documents?: string[]; offerLabel?: string; conditions?: string[];
}
const localized = () => ({
  en: jsonb('en').$type<Translation>(),
  /** Les autres langues : { es: { title… }, ar: … }. Un champ absent retombe sur l'anglais, puis sur le texte d'origine. */
  i18n: jsonb('i18n').$type<Partial<Record<Lang, Translation>>>(),
  /** Pays concernés. Vide : le monde entier. */
  countries: text('countries').array().notNull().default([]),
});

export const opportunities = pgTable('opportunities', {
  id: id(),
  slug: text('slug').notNull().unique(),
  kind: text('kind').$type<OpportunityKind>().notNull(),
  title: text('title').notNull(), summary: text('summary').notNull(), body: text('body').notNull().default(''),
  provider: text('provider').notNull(), url: text('url').notNull(), amountLabel: text('amount_label'),
  deadline: date('deadline'), deadlineNote: text('deadline_note'),
  steps: text('steps').array().notNull().default([]), documents: text('documents').array().notNull().default([]),
  tags: text('tags').array().notNull().default([]),
  ...localized(),
  /** Relie une fiche au résultat correspondant du simulateur. */
  aidKey: text('aid_key'),
  rank: integer('rank').notNull().default(100),
  verifiedOn: date('verified_on').notNull().default(sql`current_date`),
  published: boolean('published').notNull().default(true),
  createdAt: createdAt(),
}, (t) => [index('opportunities_kind').on(t.kind, t.rank), index('opportunities_deadline').on(t.deadline)]);

export const deals = pgTable('deals', {
  id: id(),
  slug: text('slug').notNull().unique(),
  category: text('category').$type<DealCategory>().notNull(),
  title: text('title').notNull(), company: text('company').notNull(), summary: text('summary').notNull(), url: text('url').notNull(),
  offerLabel: text('offer_label').notNull(), priceCents: integer('price_cents'), regularPriceCents: integer('regular_price_cents'),
  conditions: text('conditions').array().notNull().default([]), validUntil: date('valid_until'), ...localized(),
  rank: integer('rank').notNull().default(100),
  verifiedOn: date('verified_on').notNull().default(sql`current_date`),
  published: boolean('published').notNull().default(true),
  createdAt: createdAt(),
});

export const places = pgTable('places', {
  id: id(),
  externalId: text('external_id').notNull().unique(),
  name: text('name').notNull(), address: text('address').notNull(), city: text('city').notNull().default(''),
  lat: doublePrecision('lat').notNull(), lng: doublePrecision('lng').notNull(), hours: text('hours'),
}, (t) => [index('places_lat_lng').on(t.lat, t.lng)]);

export const savedOpportunities = pgTable('saved_opportunities', {
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  opportunityId: uuid('opportunity_id').notNull().references(() => opportunities.id, { onDelete: 'cascade' }),
  createdAt: createdAt(),
}, (t) => [primaryKey({ columns: [t.userId, t.opportunityId] })]);

export const savedDeals = pgTable('saved_deals', {
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  dealId: uuid('deal_id').notNull().references(() => deals.id, { onDelete: 'cascade' }),
  createdAt: createdAt(),
}, (t) => [primaryKey({ columns: [t.userId, t.dealId] })]);

export const applications = pgTable('applications', {
  id: id(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  opportunityId: uuid('opportunity_id').notNull().references(() => opportunities.id, { onDelete: 'cascade' }),
  status: text('status').$type<ApplicationStatus>().notNull().default('a_faire'),
  notes: text('notes').notNull().default(''), dueOn: date('due_on'),
  documents: jsonb('documents').$type<{ label: string; done: boolean }[]>().notNull().default([]),
  updatedAt: ts('updated_at').notNull().defaultNow(), createdAt: createdAt(),
}, (t) => [unique('applications_once').on(t.userId, t.opportunityId)]);

export const posts = pgTable('posts', {
  id: id(),
  authorId: uuid('author_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  topic: text('topic').$type<Topic>().notNull(), body: text('body').notNull(),
  country: text('country'), hiddenAt: ts('hidden_at'), createdAt: createdAt(),
}, (t) => [index('posts_recent').on(t.createdAt), index('posts_author').on(t.authorId)]);

export const comments = pgTable('comments', {
  id: id(),
  postId: uuid('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  authorId: uuid('author_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  body: text('body').notNull(), hiddenAt: ts('hidden_at'), createdAt: createdAt(),
}, (t) => [index('comments_post').on(t.postId, t.createdAt)]);

export const postLikes = pgTable('post_likes', {
  postId: uuid('post_id').notNull().references(() => posts.id, { onDelete: 'cascade' }),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
}, (t) => [primaryKey({ columns: [t.postId, t.userId] })]);

export const blocks = pgTable('blocks', {
  blockerId: uuid('blocker_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  blockedId: uuid('blocked_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt: createdAt(),
}, (t) => [primaryKey({ columns: [t.blockerId, t.blockedId] })]);

export const reports = pgTable('reports', {
  id: id(),
  reporterId: uuid('reporter_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  targetType: text('target_type').$type<'post' | 'comment' | 'user'>().notNull(), targetId: uuid('target_id').notNull(),
  reason: text('reason').$type<ReportReason>().notNull(), details: text('details').notNull().default(''),
  resolvedAt: ts('resolved_at'), resolvedBy: uuid('resolved_by').references(() => users.id, { onDelete: 'set null' }),
  createdAt: createdAt(),
}, (t) => [unique('reports_once').on(t.reporterId, t.targetType, t.targetId), index('reports_target').on(t.targetType, t.targetId)]);

export const conversations = pgTable('conversations', {
  id: id(),
  /** userA < userB, pour qu'une paire n'ait qu'une conversation. */
  userA: uuid('user_a').notNull().references(() => users.id, { onDelete: 'cascade' }),
  userB: uuid('user_b').notNull().references(() => users.id, { onDelete: 'cascade' }),
  lastAt: ts('last_at').notNull().defaultNow(), createdAt: createdAt(),
}, (t) => [uniqueIndex('conversations_pair').on(t.userA, t.userB), index('conversations_b').on(t.userB)]);

export const messages = pgTable('messages', {
  id: id(),
  conversationId: uuid('conversation_id').notNull().references(() => conversations.id, { onDelete: 'cascade' }),
  senderId: uuid('sender_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  body: text('body').notNull(), readAt: ts('read_at'), createdAt: createdAt(),
}, (t) => [index('messages_conversation').on(t.conversationId, t.createdAt)]);

export const notifications = pgTable('notifications', {
  id: id(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  type: text('type').$type<'deadline' | 'comment' | 'message' | 'system'>().notNull(),
  title: text('title').notNull(), body: text('body').notNull(), link: text('link'),
  /** Empêche d'envoyer deux fois le même rappel. */
  dedupeKey: text('dedupe_key').unique(),
  readAt: ts('read_at'), createdAt: createdAt(),
}, (t) => [index('notifications_user').on(t.userId, t.createdAt)]);

export const pushTokens = pgTable('push_tokens', {
  token: text('token').primaryKey(),
  userId: uuid('user_id').notNull().references(() => users.id, { onDelete: 'cascade' }),
  createdAt: createdAt(),
});
