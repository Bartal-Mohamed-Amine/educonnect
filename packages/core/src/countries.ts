import { COUNTRY_NAMES } from './countries-data';
import { LANGS, getLang } from './i18n';

export type Country = string;
export const COUNTRIES = Object.keys(COUNTRY_NAMES);
export const isCountry = (code: string): boolean => Object.hasOwn(COUNTRY_NAMES, code);
export const countryName = (code: Country): string => COUNTRY_NAMES[code]?.[LANGS.indexOf(getLang())] ?? code;
export const flag = (code: Country): string => String.fromCodePoint(...[...code].map((c) => 0x1f1a5 + c.charCodeAt(0)));

/** Autres noms que les gens tapent. */
const ALIASES: Record<Country, string> = {
  CI: 'ivory coast', CZ: 'czech republic republique tcheque', TR: 'turkey', GB: 'uk england britain scotland wales angleterre', US: 'usa america amerique', KR: 'south korea', KP: 'north korea',
  CD: 'drc rdc zaire', MM: 'burma birmanie', SZ: 'swaziland', MK: 'macedonia macedoine', AE: 'uae emirates', NL: 'holland hollande', CV: 'cape verde', VA: 'vatican',
};
const simplify = (s: string) => s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[^\p{L} ]/gu, ' ');
/** Cherche dans toutes les langues, sans accents. */
export function searchCountries(q: string, first: Country[] = []): Country[] {
  const needle = simplify(q).trim();
  const sorted = COUNTRIES.filter((c) => !needle || [...COUNTRY_NAMES[c]!, ALIASES[c] ?? ''].some((n) => simplify(n).includes(needle)) || c.toLowerCase() === needle)
    .sort((a, b) => countryName(a).localeCompare(countryName(b)));
  return needle ? sorted : [...first.filter(isCountry), ...sorted.filter((c) => !first.includes(c))];
}

export const EEA = 'AT BE BG HR CY CZ DK EE FI FR DE GR HU IE IT LV LT LU MT NL PL PT RO SK SI ES SE IS LI NO CH'.split(' ');
export const AFRICA = 'DZ AO BJ BW BF BI CM CV CF TD KM CG CD CI DJ EG GQ ER SZ ET GA GM GH GN GW KE LS LR LY MG MW ML MR MU MA MZ NA NE NG RW ST SN SC SL SO ZA SS SD TZ TG TN UG ZM ZW'.split(' ');
export const COMMONWEALTH_DEVELOPING = 'BD BW CM DM SZ FJ GA GM GH GD GY IN JM KE KI LS MW MY MV MU MZ NA NR NG PK PG RW LC VC WS SL SB ZA LK TZ TG TO TV UG VU ZM'.split(' ');
