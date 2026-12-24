import type { Lang } from '@educonnect/core';
import { sql } from 'drizzle-orm';
import type { AnyPgColumn } from 'drizzle-orm/pg-core';
import type { Translation } from '../db';

interface Translated { en: AnyPgColumn; i18n: AnyPgColumn }
/** La traduction demandée, sinon l'anglais, sinon le texte d'origine. */
export const inLang = <C extends AnyPgColumn>(lang: Lang, column: C, from: Translated, key: keyof Translation) =>
  lang === 'fr' ? sql<C['_']['data']>`${column}` : sql<C['_']['data']>`coalesce(${from.i18n} -> ${lang}::text ->> ${key}::text, ${from.en} ->> ${key}::text, ${column})`;
export const listInLang = (lang: Lang, column: AnyPgColumn, from: Translated, key: keyof Translation) =>
  lang === 'fr' ? sql<string[]>`to_jsonb(${column})` : sql<string[]>`coalesce(${from.i18n} -> ${lang}::text -> ${key}::text, ${from.en} -> ${key}::text, to_jsonb(${column}))`;
