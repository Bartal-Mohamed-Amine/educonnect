import { locale, t } from '@educonnect/core';

const day = () => new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
const short = () => new Intl.DateTimeFormat(locale(), { day: 'numeric', month: 'short' });
const hour = () => new Intl.DateTimeFormat(locale(), { hour: '2-digit', minute: '2-digit' });
const price = () => new Intl.NumberFormat(locale(), { style: 'currency', currency: 'EUR', minimumFractionDigits: 0 });

/** Pour les dates sans heure (AAAA-MM-JJ). */
export const formatDay = (iso: string) => day().format(new Date(`${iso}T00:00:00Z`));
export function daysUntil(iso: string): number {
  const now = new Date();
  return Math.round((Date.parse(`${iso}T00:00:00Z`) - Date.UTC(now.getFullYear(), now.getMonth(), now.getDate())) / 864e5);
}
export function countdown(iso: string): string {
  const n = daysUntil(iso);
  if (n < 0) return t`Date passée`;
  return n === 0 ? t`Aujourd’hui` : n === 1 ? t`Demain` : t`Dans ${n} jours`;
}
export function ago(iso: string): string {
  const minutes = Math.floor((Date.now() - Date.parse(iso)) / 6e4);
  if (minutes < 1) return t`à l’instant`;
  if (minutes < 60) return t`il y a ${minutes} min`;
  if (minutes < 1440) return t`il y a ${Math.floor(minutes / 60)} h`;
  return minutes < 10080 ? t`il y a ${Math.floor(minutes / 1440)} j` : short().format(new Date(iso));
}
export const formatHour = (iso: string) => hour().format(new Date(iso));
export const formatPrice = (cents: number) => (cents === 0 ? t`Gratuit` : price().format(cents / 100));
/** « 2027-1-5 », « 05/01/2027 » vers AAAA-MM-JJ, ou null si la date n'existe pas. */
export function parseDay(input: string): string | null {
  const fr = /^(\d{1,2})[/. -](\d{1,2})[/. -](\d{4})$/.exec(input.trim());
  if (!fr) return null;
  const iso = `${fr[3]}-${fr[2]!.padStart(2, '0')}-${fr[1]!.padStart(2, '0')}`;
  const d = new Date(`${iso}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().startsWith(iso) ? iso : null;
}
export const toInputDay = (iso: string) => iso.split('-').reverse().join('/');
