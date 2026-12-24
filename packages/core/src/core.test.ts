import { afterEach, describe, expect, it } from 'vitest';
import { BOURSE_ANNUAL, CEILINGS, DEFAULT_SITUATION, chargePoints, COUNTRIES, NATIONAL_AID, SCHOLARSHIPS, countryName, distanceKm, echelonFor, evaluate, isCountry, money, registerSchema, searchCountries, setLang, t, translator, type Situation } from './index';

const run = (patch: Partial<Situation>) => evaluate({ ...DEFAULT_SITUATION, home: 'FR', study: 'FR', ...patch }, '2026-12-22');
const ma = (patch: Partial<Situation>) => run({ home: 'MA', study: 'MA', ...patch });
afterEach(() => setLang('fr'));
const verdict = (patch: Partial<Situation>, key: string) => run(patch).national.find((a) => a.key === key)!.verdict;

describe('barème de la bourse', () => {
  it('est cohérent : 18 lignes, plafonds croissants avec les points, décroissants avec l’échelon', () => {
    expect(CEILINGS).toHaveLength(18);
    CEILINGS.forEach((row, p) => {
      expect(row).toHaveLength(8);
      for (let e = 1; e < 8; e++) expect(row[e]!).toBeLessThan(row[e - 1]!);
      if (p) row.forEach((v, e) => expect(v).toBeGreaterThan(CEILINGS[p - 1]![e]!));
    });
  });
  it('compte les points de charge', () => {
    expect(chargePoints({ distanceKm: 29, siblings: 0, siblingsInHigherEd: 0 })).toBe(0);
    expect(chargePoints({ distanceKm: 30, siblings: 2, siblingsInHigherEd: 1 })).toBe(7);
    expect(chargePoints({ distanceKm: 250, siblings: 0, siblingsInHigherEd: 0 })).toBe(2);
    expect(chargePoints({ distanceKm: 900, siblings: 8, siblingsInHigherEd: 8 })).toBe(17);
    expect(chargePoints({ distanceKm: 0, siblings: 1, siblingsInHigherEd: 5 })).toBe(4);
  });
  it('trouve l’échelon aux bornes exactes', () => {
    expect(echelonFor(35086, 0)).toBe('0bis');
    expect(echelonFor(35087, 0)).toBeNull();
    expect(echelonFor(23850, 0)).toBe('1');
    expect(echelonFor(0, 0)).toBe('7');
    expect(echelonFor(12000, 0)).toBe('5');
  });
});

describe('simulateur', () => {
  it('additionne seulement les aides certaines et chiffrées', () => {
    const r = run({ householdIncome: 18000, distanceKm: 120, bacTresBien: true, housing: 'location', rent: 450, bourseLyceeEtMobilite: true });
    expect(r.echelon).toBe('3');
    expect(r.total.min).toBe(BOURSE_ANNUAL['3'] + 283 + 900 + 500);
    expect(r.total.max).toBe(r.total.min);
  });
  it('ne compte jamais le prêt ni une aide à vérifier', () => {
    const r = run({ householdIncome: 90000, hardship: true });
    expect(r.total).toEqual({ min: 0, max: 0 });
    expect(r.national.find((a) => a.key === 'pret')!.countsInTotal).toBe(false);
  });
  it('sans revenu connu, la bourse reste à vérifier', () => {
    expect(verdict({}, 'bourse')).toBe('a_verifier');
    expect(run({}).total.max).toBe(0);
  });
  it('applique la réforme des APL du 1er juillet 2026', () => {
    const loc = { home: 'MA', housing: 'location' } as const;
    expect(verdict({ ...loc }, 'logement')).toBe('non');
    expect(verdict({ ...loc, bourse: 'oui' }, 'logement')).toBe('oui');
    expect(verdict({ ...loc, status: 'alternant' }, 'logement')).toBe('oui');
    expect(verdict({ ...loc, taxHomeTwoYears: true }, 'logement')).toBe('a_verifier');
    expect(verdict({ housing: 'location' }, 'logement')).toBe('oui');
    expect(verdict({ housing: 'parents' }, 'logement')).toBe('non');
  });
  it('respecte les limites d’âge', () => {
    expect(verdict({ age: 27, householdIncome: 10000 }, 'bourse')).toBe('oui');
    expect(verdict({ age: 28, householdIncome: 10000 }, 'bourse')).toBe('non');
    expect(verdict({ age: 34, hardship: true }, 'aide_ponctuelle')).toBe('a_verifier');
    expect(verdict({ age: 35, hardship: true }, 'aide_ponctuelle')).toBe('non');
    expect(verdict({ age: 17 }, 'pret')).toBe('non');
    expect(verdict({ age: 28 }, 'pret')).toBe('non');
  });
  it('un alternant n’a pas la bourse mais peut viser Mobili-Jeune', () => {
    const s = { status: 'alternant', housing: 'location', householdIncome: 5000 } as const;
    expect(verdict(s, 'bourse')).toBe('non');
    expect(verdict(s, 'mobili_jeune')).toBe('a_verifier');
    expect(verdict({ ...s, age: 30 }, 'mobili_jeune')).toBe('non');
  });
  it('plafonds Visale et C2S', () => {
    expect(verdict({ housing: 'location', zone: 'autre', rent: 680 }, 'visale')).toBe('oui');
    expect(verdict({ housing: 'location', zone: 'autre', rent: 681 }, 'visale')).toBe('non');
    expect(verdict({ housing: 'location', zone: 'idf', rent: 1000 }, 'visale')).toBe('oui');
    expect(verdict({ age: 26, housing: 'location', monthlyIncome: 868 }, 'c2s')).toBe('oui');
    expect(verdict({ age: 26, housing: 'location', monthlyIncome: 1300 }, 'c2s')).toBe('non');
  });
  it('l’allocation annuelle exclut les boursiers', () => {
    expect(verdict({ hardship: true, bourse: 'oui' }, 'allocation_annuelle')).toBe('non');
    expect(verdict({ hardship: true }, 'allocation_annuelle')).toBe('a_verifier');
  });
  it('classe les droits ouverts en premier', () => {
    const v = run({ householdIncome: 12000, housing: 'location', hardship: true }).national.map((a) => a.verdict);
    expect(v).toEqual([...v].sort((a, b) => ['oui', 'a_verifier', 'non'].indexOf(a) - ['oui', 'a_verifier', 'non'].indexOf(b)));
  });
});

describe('validation', () => {
  it('refuse les mots de passe faibles et normalise l’email', () => {
    expect(registerSchema.safeParse({ email: 'a@b.fr', password: 'court', name: 'Ana' }).success).toBe(false);
    expect(registerSchema.safeParse({ email: 'a@b.fr', password: 'MotDePasse123', name: 'Ana' }).success).toBe(false);
    expect(registerSchema.parse({ email: ' A@B.FR ', password: 'cheval-pile-agrafe', name: ' Ana ' })).toMatchObject({ email: 'a@b.fr', name: 'Ana' });
  });
  it('calcule une distance', () => {
    expect(distanceKm({ lat: 48.8566, lng: 2.3522 }, { lat: 45.764, lng: 4.8357 })).toBeCloseTo(392, -1);
  });
});

describe('le monde', () => {
  const abroad = (patch: Partial<Situation>, key: string) => run({ study: 'NG', home: 'NG', studyAbroad: true, ...patch }).abroad.find((a) => a.key === key)!.verdict;
  it('répond pour chaque pays d’études, sans jamais inventer de montant', () => {
    for (const study of COUNTRIES) {
      const r = run({ home: 'BR', study, studyAbroad: true });
      expect(r.national.length, study).toBeGreaterThan(0);
      expect(r.abroad).toHaveLength(SCHOLARSHIPS.length);
      if (r.coverage !== 'detail') expect(r.total, study).toEqual({ min: 0, max: 0 });
    }
    expect(run({ study: 'NG', home: 'NG' }).coverage).toBe('office');
    expect(run({ study: 'FJ', home: 'FJ' }).coverage).toBe('aucun');
  });
  it('n’utilise que des codes de pays valides et des liens https', () => {
    for (const x of SCHOLARSHIPS) {
      for (const c of [...x.hosts, ...(x.only ?? []), ...(x.except ?? [])]) expect(isCountry(c), `${x.key} ${c}`).toBe(true);
      expect(x.url).toMatch(/^https:/);
    }
    for (const [c, x] of Object.entries(NATIONAL_AID)) { expect(isCountry(c)).toBe(true); expect(x.url).toMatch(/^https:/); }
  });
  it('respecte nationalité, âge, niveau et expérience', () => {
    expect(abroad({ nextStage: 'master', age: 29 }, 'turkiye')).toBe('a_verifier');
    expect(abroad({ nextStage: 'master', age: 30 }, 'turkiye')).toBe('non');
    expect(abroad({ nextStage: 'licence', age: 21 }, 'turkiye')).toBe('non');
    expect(abroad({ nextStage: 'licence' }, 'erasmus_mundus')).toBe('non');
    expect(abroad({ nextStage: 'master' }, 'chevening')).toBe('non');
    expect(abroad({ nextStage: 'master', hasWorked: true }, 'chevening')).toBe('a_verifier');
    expect(abroad({ nextStage: 'master' }, 'commonwealth')).toBe('a_verifier');
    expect(abroad({ nextStage: 'master', home: 'BR' }, 'commonwealth')).toBe('non');
    expect(abroad({ nextStage: 'master', home: 'BR' }, 'mandela_rhodes')).toBe('non');
    expect(abroad({ nextStage: 'master', home: 'DE' }, 'chevening')).toBe('non');
    expect(run({ studyAbroad: false }).abroad).toEqual([]);
  });
  it('met d’abord les bourses dont la date approche, jamais une date passée', () => {
    const first = (today: string) => evaluate({ ...DEFAULT_SITUATION, studyAbroad: true, nextStage: 'master' }, today).abroad[0]!.key;
    expect(first('2026-12-22')).toBe('eiffel');
    expect(first('2027-01-10')).toBe('stipendium_hungaricum');
    expect(first('2027-01-20')).toBe('turkiye');
  });
  it('Maroc : bourse Minhaty, cité et restaurant', () => {
    const v = (patch: Partial<Situation>, key: string) => ma(patch).national.find((a) => a.key === key)!.verdict;
    expect(v({ level: 'lycee', age: 18 }, 'ma_minhaty')).toBe('a_verifier');
    expect(v({ level: 'L2' }, 'ma_minhaty')).toBe('non');
    expect(v({ level: 'L1', age: 26 }, 'ma_minhaty')).toBe('non');
    expect(v({ publicUni: false }, 'ma_minhaty')).toBe('non');
    expect(v({ home: 'SN' }, 'ma_minhaty')).toBe('non');
    expect(v({ farFromHome: true }, 'ma_cite')).toBe('a_verifier');
    expect(v({ farFromHome: true, age: 27 }, 'ma_cite')).toBe('non');
    expect(v({}, 'ma_resto')).toBe('oui');
    expect(ma({ bourse: 'oui' })).toMatchObject({ currency: 'MAD', total: { min: 3167, max: 6334 } });
    expect(ma({ level: 'lycee' }).total.max).toBe(0);
  });
  it('France : la nationalité vient du pays d’origine', () => {
    expect(verdict({ home: 'ES', housing: 'location' }, 'logement')).toBe('oui');
    expect(verdict({ home: 'SN', householdIncome: 5000 }, 'bourse')).toBe('non');
    expect(verdict({ home: 'SN', taxHomeTwoYears: true, householdIncome: 5000 }, 'bourse')).toBe('oui');
  });
  it('trouve un pays dans les deux langues, sans accents', () => {
    expect(searchCountries('cote')).toContain('CI');
    expect(searchCountries('ivory')).toContain('CI');
    expect(searchCountries('algerie')).toEqual(['DZ']);
    expect(searchCountries('', ['MA'])[0]).toBe('MA');
    setLang('en'); expect(countryName('DE')).toBe('Germany');
  });
  it('traduit avec des valeurs et formate l’argent', () => {
    expect(t`Date limite dans ${3} jours.`).toBe('Date limite dans 3 jours.');
    expect(translator('en')`Date limite dans ${3} jours.`).toBe('Deadline in 3 days.');
    expect(money(6270, 'EUR').replace(/\s/g, ' ')).toBe('6 270 €');
    setLang('en'); expect(money(6270, 'EUR')).toBe('€6,270');
  });
});
