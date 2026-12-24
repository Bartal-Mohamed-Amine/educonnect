import { readFileSync } from 'node:fs';

/** Environ 10 000 universités de 200 pays : github.com/Hipo/university-domains-list */
const file = ['./university-domains.txt', '../university-domains.txt'].map((p) => new URL(p, import.meta.url));
const read = () => { for (const f of file) { try { return readFileSync(f, 'utf8'); } catch { /* chemin suivant */ } } throw new Error('university-domains.txt introuvable'); };
/** Absentes de la liste. */
const MISSING = ['um6p.ma', 'emsi.ma', 'emsi-edu.ma'];
const DOMAINS = new Set([...read().split('\n').filter(Boolean), ...MISSING]);
/** Zones que les registres nationaux réservent à l'enseignement : .edu, .edu.ng, .ac.ma, .ac.uk… */
const RESERVED = /[^.]\.(edu|(edu|ac)\.[a-z]{2})$/;
const FRENCH = /^(univ|etu|etud|etudiant|etudiants|ens|insa|iut|iae|polytech|sciencespo|imt|cnam)(-|$)/;

/** Volontairement strict : un oubli se corrige, un faux badge trompe. */
export function isAcademicEmail(address: string): boolean {
  const host = address.toLowerCase().split('@')[1];
  if (!host || !host.includes('.')) return false;
  if (RESERVED.test(host)) return true;
  const labels = host.split('.');
  for (let i = 0; i < labels.length - 1; i++) if (DOMAINS.has(labels.slice(i).join('.'))) return true;
  // Le domaine enregistré doit être académique : « etu.mon-site.fr » ne suffit pas.
  return host.endsWith('.fr') && FRENCH.test(labels[labels.length - 2]!);
}
