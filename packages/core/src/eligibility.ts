import { z } from 'zod';
import { ECHELONS, type Echelon } from './bourse';
import { countryName, isCountry, type Country } from './countries';
import { france } from './france';
import { pick, t } from './i18n';
import { morocco } from './morocco';
import { STATE_AID, stateAid } from './destinations';
import { NATIONAL_AID, SCHOLARSHIPS, type Scholarship, type Stage } from './world';

const country = z.string().refine(isCountry);
/**
 * Les réponses contiennent des données financières et familiales.
 * Elles restent sur le téléphone : aucune route de l'API ne les accepte.
 */
export const situationSchema = z.object({
  /** Nationalité, puis pays d'études. */
  home: country, study: country,
  age: z.number().int().min(14).max(80),
  status: z.enum(['etudiant', 'alternant']),
  level: z.enum(['lycee', 'L1', 'L2', 'L3', 'M1', 'M2', 'doctorat', 'autre']),
  studyAbroad: z.boolean(), nextStage: z.enum(['licence', 'master', 'doctorat']), hasWorked: z.boolean(),
  hardship: z.boolean(),
  bourse: z.enum(['oui', 'non', 'ne_sais_pas']),
  /** Ressources personnelles moyennes par mois. */
  monthlyIncome: z.number().min(0).max(1_000_000).nullable(),
  /* France */
  taxHomeTwoYears: z.boolean(), echelon: z.enum(ECHELONS).nullable(), householdIncome: z.number().min(0).max(10_000_000).nullable(),
  siblings: z.number().int().min(0).max(15), siblingsInHigherEd: z.number().int().min(0).max(15), distanceKm: z.number().min(0).max(20_000),
  housing: z.enum(['parents', 'crous', 'location', 'colocation']), zone: z.enum(['idf', 'grande_ville', 'autre']), rent: z.number().min(0).max(10_000).nullable(),
  bacTresBien: z.boolean(), bourseLyceeEtMobilite: z.boolean(), changeRegionMaster: z.boolean(),
  /* Maroc */
  publicUni: z.boolean(), rsu: z.enum(['oui', 'non', 'ne_sais_pas']), farFromHome: z.boolean(), hasJob: z.boolean(),
  /* Grandes destinations */
  /** Titre de séjour durable, pour un étranger. */
  settled: z.boolean(), livesAway: z.boolean(), isee: z.number().min(0).max(1_000_000).nullable(),
  /** Pays où l'étudiant aimerait partir. */
  target: country.nullable(),
});
export type Situation = z.infer<typeof situationSchema>;

export const DEFAULT_SITUATION: Situation = {
  home: 'MA', study: 'MA', age: 20, status: 'etudiant', level: 'L1', studyAbroad: false, nextStage: 'master', hasWorked: false, hardship: false,
  bourse: 'ne_sais_pas', monthlyIncome: null, taxHomeTwoYears: false, echelon: null, householdIncome: null, siblings: 0, siblingsInHigherEd: 0, distanceKm: 0,
  housing: 'parents', zone: 'autre', rent: null, bacTresBien: false, bourseLyceeEtMobilite: false, changeRegionMaster: false,
  publicUni: true, rsu: 'ne_sais_pas', farFromHome: false, hasJob: false, settled: false, livesAway: false, isee: null, target: null,
};

/** oui = les conditions connues sont remplies ; a_verifier = une donnée manque ou un service décide. */
export type Verdict = 'oui' | 'a_verifier' | 'non';
export interface AidResult {
  key: string; name: string; provider: string; group?: 'national' | 'abroad'; verdict: Verdict; reason: string;
  /** Valeur sur l'année. null quand un organisme calcule au cas par cas. */
  annual: { min: number; max: number } | null;
  amountLabel: string;
  /** false pour ce qui n'est pas de l'argent reçu : prêt, garantie, tarif. */
  countsInTotal: boolean; nextStep: string; url: string; deadline?: string;
}
export interface NationalReport { currency: string; echelon: Echelon | null; aids: AidResult[] }
export interface EligibilityReport {
  /** detail = règles calculées ; office = organisme officiel connu ; aucun = pays pas encore couvert. */
  coverage: 'detail' | 'office' | 'aucun';
  currency: string; echelon: Echelon | null; national: AidResult[]; abroad: AidResult[];
  /** Aides du pays visé, pour quelqu'un qui arrive avec un permis d'études. */
  target: AidResult[];
  /** Somme des seules aides « oui » chiffrables. */
  total: { min: number; max: number }; toCheck: number;
}

/** Pays dont les règles sont calculées. Pour en ajouter un : un fichier comme morocco.ts, puis une ligne ici. */
const PACKS: Record<Country, (s: Situation) => NationalReport> = { FR: france, MA: morocco };
export const DETAILED_COUNTRIES = [...Object.keys(PACKS), ...Object.keys(STATE_AID)];

const campusAid = (): AidResult => ({
  group: 'national', verdict: 'a_verifier', annual: null, countsInTotal: false, key: 'campus', name: 'Aide de votre université', provider: 'Votre établissement', amountLabel: '', url: '',
  reason: 'Presque toutes les universités ont un fonds de solidarité, des bourses internes ou des exonérations, souvent ouverts aux étudiants étrangers.',
  nextStep: 'Écrivez au service des aides financières ou des affaires étudiantes, et demandez la liste et les dates.',
});
function office(s: Situation): NationalReport {
  const aid = NATIONAL_AID[s.study];
  const name = countryName(s.study);
  const local = s.home === s.study;
  const base = { group: 'national' as const, verdict: 'a_verifier' as const, annual: null, countsInTotal: false };
  const campus = campusAid();
  if (!aid) return { currency: '', echelon: null, aids: [campus] };
  return {
    currency: '', echelon: null, aids: [{
      ...base, key: `office_${s.study}`, name: aid.name, provider: t`Organisme officiel, ${name}`, amountLabel: aid.amount ? pick(aid.amount) : '', url: aid.url,
      reason: pick(aid.about),
      nextStep: local ? 'Commencez par ce site : c’est lui qui fait foi.' : 'Conçu d’abord pour les citoyens et les résidents. Vérifiez sur le site si votre titre de séjour y donne droit.',
    }, campus],
  };
}

const STAGE_OK = (x: Scholarship, stage: Stage) => x.stages.includes(stage);
export function matchScholarships(s: Pick<Situation, 'home' | 'study' | 'age' | 'nextStage' | 'hasWorked'>): AidResult[] {
  return SCHOLARSHIPS.map((x): AidResult => {
    const base = {
      key: x.key, name: x.name, provider: pick(x.provider), group: 'abroad' as const, annual: null, amountLabel: pick(x.amount), countsInTotal: false,
      nextStep: pick(x.when), url: x.url, ...(x.deadline ? { deadline: x.deadline } : {}),
    };
    const max = x.maxAge?.[s.nextStage];
    const problem = !STAGE_OK(x, s.nextStage) ? 'N’existe pas pour le niveau que vous visez.'
      : x.only && !x.only.includes(s.home) ? 'Votre nationalité ne figure pas parmi celles qui sont acceptées.'
      : x.except?.includes(s.home) ? 'Votre nationalité n’est pas acceptée.'
      : max !== undefined && s.age > max ? t`Il faut avoir ${max} ans au plus.`
      : x.needsWork && !s.hasWorked ? 'Demande au moins deux ans d’expérience professionnelle.' : null;
    return problem ? { ...base, verdict: 'non', reason: problem } : { ...base, verdict: 'a_verifier', reason: pick(x.summary) };
  });
}

const ORDER: Record<Verdict, number> = { oui: 0, a_verifier: 1, non: 2 };
export function evaluate(input: Situation, today = new Date().toISOString().slice(0, 10)): EligibilityReport {
  const s = situationSchema.parse(input);
  const pack = PACKS[s.study];
  const known = STATE_AID[s.study];
  const report = pack ? pack(s) : known ? stateAid(s) : office(s);
  if (known && !known.aids.some((a) => a.key === 'us_college')) report.aids.push(campusAid());
  const national = report.aids.sort((a, b) => ORDER[a.verdict] - ORDER[b.verdict] || (b.annual?.max ?? 0) - (a.annual?.max ?? 0));
  // Les dates encore ouvertes d'abord ; une date passée ne compte plus comme une date.
  const due = (a: AidResult) => (a.deadline && a.deadline >= today ? a.deadline : '9999');
  const abroad = s.studyAbroad ? matchScholarships(s).sort((a, b) => ORDER[a.verdict] - ORDER[b.verdict] || due(a).localeCompare(due(b))) : [];
  // Ailleurs, on ne compte que ce qui est ouvert à quelqu'un qui vient d'arriver : ni emploi, ni titre durable.
  const target = s.studyAbroad && s.target && s.target !== s.study && STATE_AID[s.target]
    ? stateAid({ ...s, study: s.target, settled: false, hasJob: false, livesAway: true, isee: null, householdIncome: null, publicUni: true }, s.nextStage).aids.filter((a) => a.verdict !== 'non') : [];
  const sure = national.filter((a) => a.verdict === 'oui' && a.countsInTotal && a.annual);
  return {
    coverage: pack || known ? 'detail' : NATIONAL_AID[s.study] ? 'office' : 'aucun', currency: report.currency, echelon: report.echelon, national, abroad, target,
    total: { min: sure.reduce((n, a) => n + a.annual!.min, 0), max: sure.reduce((n, a) => n + a.annual!.max, 0) },
    toCheck: [...national, ...target, ...abroad].filter((a) => a.verdict === 'a_verifier').length,
  };
}
