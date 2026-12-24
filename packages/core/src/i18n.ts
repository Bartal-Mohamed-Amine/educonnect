import { AR } from './ar';
import { EN } from './en';
import { ES } from './es';
import { PT } from './pt';

/**
 * Le texte source est en français et sert de clé, comme avec gettext.
 * Ajouter une langue : un dictionnaire comme es.ts, une entrée ici, puis les noms de pays (countries-data.ts).
 */
export const LANGS = ['en', 'fr', 'ar', 'es', 'pt'] as const;
export type Lang = (typeof LANGS)[number];
export const LANG_NAME: Record<Lang, string> = { en: 'English', fr: 'Français', ar: 'العربية', es: 'Español', pt: 'Português' };
export const DICTIONARY: Record<Lang, Record<string, string> | null> = { fr: null, en: EN, ar: AR, es: ES, pt: PT };
/** Chiffres 0-9 en arabe aussi : ce sont ceux des formulaires et des montants officiels. */
const LOCALE: Record<Lang, string> = { fr: 'fr-FR', en: 'en-GB', ar: 'ar-u-nu-latn', es: 'es-ES', pt: 'pt-PT' };

let current: Lang = 'fr';
export const setLang = (lang: Lang) => { current = lang; };
export const getLang = (): Lang => current;
export const locale = () => LOCALE[current];
export const isRtl = (lang: Lang = current) => lang === 'ar';

/** Sans traduction, l'anglais vaut mieux que le français pour qui ne parle ni l'un ni l'autre. */
export function tr(text: string, lang: Lang = current): string {
  return DICTIONARY[lang]?.[text] ?? (lang === 'fr' ? text : EN[text] ?? text);
}
function format(lang: Lang, parts: readonly string[], values: readonly unknown[]): string {
  const key = parts.reduce((out, part, i) => out + part + (i < values.length ? `{${i}}` : ''), '');
  return tr(key, lang).replace(/\{(\d+)\}/g, (_, i: string) => String(values[Number(i)] ?? ''));
}
/** t`Dans ${n} jours` cherche la clé « Dans {0} jours ». */
export const t = (parts: TemplateStringsArray, ...values: unknown[]) => format(current, parts, values);
/** Pour le serveur, qui parle plusieurs langues à la fois. */
export const translator = (lang: Lang) => (parts: TemplateStringsArray, ...values: unknown[]) => format(lang, parts, values);

/** Texte de contenu, écrit en français et en anglais. Les autres langues sont dans leur dictionnaire, sous la clé française. */
export interface Text { fr: string; en: string }
export const pick = (text: Text, lang: Lang = current): string => (lang === 'fr' ? text.fr : lang === 'en' ? text.en : DICTIONARY[lang]?.[text.fr] ?? text.en);
