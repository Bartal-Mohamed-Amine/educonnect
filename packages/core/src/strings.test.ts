import { readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import ts from 'typescript';
import { expect, it } from 'vitest';
import { DESTINATIONS, STATE_AID } from './destinations';
import { EN } from './en';
import { DICTIONARY } from './i18n';
import { NATIONAL_AID, SCHOLARSHIPS } from './world';

/** Relève chaque texte français du code et vérifie qu'il a sa traduction. Un oubli fait échouer les tests. */
const root = fileURLToPath(new URL('../../..', import.meta.url));
const walk = (dir: string): string[] => readdirSync(root + dir, { withFileTypes: true, recursive: true }).filter((e) => e.isFile() && /\.tsx?$/.test(e.name)).map((e) => `${e.parentPath}/${e.name}`);
const SOURCES = [
  ...walk('apps/mobile/src'), ...walk('apps/api/src/routes'), ...walk('apps/api/src/lib'), `${root}apps/api/src/app.ts`, `${root}apps/api/src/jobs/reminders.ts`,
  ...['france', 'morocco', 'destinations', 'eligibility', 'schemas'].map((f) => `${root}packages/core/src/${f}.ts`),
];
/** Textes techniques, noms propres, ou identiques dans les deux langues. */
const SKIP = /^(\/|https?:|[a-z_]+[:.]|#|\(|select |GET|POST|PUT|PATCH|DELETE|case |exists |coalesce|to_jsonb|array|current_date|now\(\)|not exists|count\(|mode\(|string_agg|asc |desc )|@|educonnect[.-]|^Bearer|Mozilla|^[a-z]+-[a-z-]+$|\.txt|application\/json/;
const looksLikeText = (s: string) => (/[À-ÿ’]/.test(s) || /^[A-Z«][a-zà-ÿ]/.test(s) || /[a-z]{2,} [a-z]{2,}/.test(s)) && !SKIP.test(s) && /[A-Za-zÀ-ÿ]{2,}/.test(s);
const CODE_ONLY = new Set(['Enter', 'Accept-Language', 'Content-Type', 'Escape', 'BricolageGrotesque_700Bold', 'BricolageGrotesque_800ExtraBold', 'AtkinsonHyperlegibleNext_400Regular', 'AtkinsonHyperlegibleNext_600SemiBold', 'DeviceNotRegistered', 'EduConnect', 'Bpifrance', 'Crous', 'Caf', 'Action Logement', 'Onousc', 'Mobili-Jeune', 'EUR', 'MAD', 'Paris', 'Lyon', 'Marseille', 'Toulouse', 'Lille', 'Bordeaux', 'Montpellier', 'Strasbourg', 'Rennes', 'Nantes', 'Grenoble', 'Nice', 'Europe/Paris', 'Authorization', 'FR', 'MA', 'trust proxy', '0 12px 32px rgba(10, 67, 51, 0.28)',
  'BAföG', 'Deutschlandstipendium', 'Beca general (MEC)', 'Borsa di studio regionale (DSU)', 'Basisbeurs', 'Aanvullende beurs', 'Student Finance', 'Postgraduate Master’s Loan', 'Pell Grant (FAFSA)', 'Federal Direct Loans', 'Canada Student Grant', 'Canada Student Loan', 'Youth Allowance', 'Austudy', 'Student Allowance', 'Student Loan', 'National Scholarship']);

function collect(): Map<string, string> {
  const found = new Map<string, string>();
  for (const file of SOURCES) {
    const sf = ts.createSourceFile(file, readFileSync(file, 'utf8'), ts.ScriptTarget.Latest, true, file.endsWith('x') ? ts.ScriptKind.TSX : ts.ScriptKind.TS);
    const add = (s: string) => { const k = s.replace(/\s+/g, ' ').trim(); if (looksLikeText(k) && !CODE_ONLY.has(k)) found.set(k, file.replace(root, '')); };
    const visit = (n: ts.Node): void => {
      if (ts.isImportDeclaration(n) || ts.isTypeNode(n)) return;
      if (ts.isCallExpression(n) && /^(log|console|sql)\b/.test(n.expression.getText(sf))) return;
      if (ts.isNewExpression(n) && n.expression.getText(sf) === 'Error') return;
      // Un texte de contenu porte déjà ses deux langues.
      if (ts.isPropertyAssignment(n) && /^(fr|en)$/.test(n.name.getText(sf))) return;
      if (ts.isTaggedTemplateExpression(n)) {
        if (n.tag.getText(sf).startsWith('sql')) return;
        if (ts.isTemplateExpression(n.template)) {
          let i = 0; add(n.template.head.text + n.template.templateSpans.map((x) => `{${i++}}${x.literal.text}`).join(''));
          n.template.templateSpans.forEach((x) => visit(x.expression)); return;
        }
        add(n.template.text); return;
      }
      if (ts.isJsxText(n)) add(n.text);
      else if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) add(n.text);
      ts.forEachChild(n, visit);
    };
    visit(sf);
  }
  return found;
}
/** Textes de contenu : chaque valeur { fr, en }. */
function content(node: unknown, out = new Map<string, string>()): Map<string, string> {
  if (node && typeof node === 'object') {
    const x = node as Record<string, unknown>;
    if (typeof x.fr === 'string' && typeof x.en === 'string') out.set(x.fr, x.en); else Object.values(x).forEach((v) => content(v, out));
  }
  return out;
}
/** Une clé faite seulement de variables et de ponctuation. */
const UNTRANSLATED = /^[\s{}\d,.:]+$/;
const used = collect();

const contents = content([SCHOLARSHIPS, NATIONAL_AID, DESTINATIONS, STATE_AID]);
if (process.env.DUMP) writeFileSync(process.env.DUMP, JSON.stringify([...new Map([...[...used.keys()].filter((k) => !UNTRANSLATED.test(k)).map((k): [string, string] => [k, EN[k] ?? k]), ...contents])]));
it('chaque texte français a sa traduction anglaise', () => {
  const missing = [...used].filter(([k]) => !(k in EN));
  if (process.env.LIST_MISSING) console.log(JSON.stringify(missing.map(([k]) => k), null, 0));
  expect(missing.map(([k, f]) => `${f} : ${k}`)).toEqual([]);
});
it('les traductions gardent les mêmes variables', () => {
  const holes = (s: string) => (s.match(/\{\d\}/g) ?? []).sort().join();
  for (const [k, v] of Object.entries(EN)) expect(holes(v), k).toBe(holes(k));
});
it.each(['ar', 'es', 'pt'] as const)('%s : chaque texte est traduit, avec les mêmes variables', (lang) => {
  const holes = (s: string) => (s.match(/\{\d\}/g) ?? []).sort().join();
  const dictionary = DICTIONARY[lang]!;
  const keys = [...new Set([...[...used.keys()].filter((k) => !UNTRANSLATED.test(k)), ...contents.keys()])];
  expect(keys.filter((k) => !dictionary[k])).toEqual([]);
  for (const [k, v] of Object.entries(dictionary)) expect(holes(v), k).toBe(holes(k));
});
