import type { Lang } from '@educonnect/core';
import { AR } from './catalog-ar';
import { ES } from './catalog-es';
import { PT } from './catalog-pt';

/** Traductions des fiches, sous leur texte français. Un texte absent s'affiche en anglais. */
export const CATALOG: Partial<Record<Lang, Record<string, string>>> = { ar: AR, es: ES, pt: PT };
