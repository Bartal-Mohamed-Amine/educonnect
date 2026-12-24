import { afterEach, describe, expect, it } from 'vitest';
import { COUNTRIES, DEFAULT_SITUATION, DESTINATIONS, LANGS, STATE_AID, countryName, evaluate, searchCountries, setLang, type Situation } from './index';

const at = (patch: Partial<Situation>) => evaluate({ ...DEFAULT_SITUATION, level: 'L2', ...patch });
const aid = (r: ReturnType<typeof evaluate>, key: string) => r.national.find((a) => a.key === key)!;
afterEach(() => setLang('fr'));

describe('grandes destinations', () => {
  it('Italie : la bourse est ouverte à toutes les nationalités, selon l’ISEE', () => {
    expect(aid(at({ home: 'NG', study: 'IT', isee: null }), 'it_dsu').verdict).toBe('a_verifier');
    const low = at({ home: 'NG', study: 'IT', isee: 12_000, livesAway: true });
    expect(aid(low, 'it_dsu').verdict).toBe('oui'); expect(low.total).toEqual({ min: 7171, max: 7171 });
    expect(at({ home: 'NG', study: 'IT', isee: 22_000, livesAway: true }).total).toEqual({ min: 3586, max: 7171 });
    // Sous le plafond national mais au-dessus de celui de certaines régions.
    expect(aid(at({ home: 'IT', study: 'IT', isee: 27_500 }), 'it_dsu').verdict).toBe('a_verifier');
    expect(aid(at({ home: 'IT', study: 'IT', isee: 28_340 }), 'it_dsu').verdict).toBe('non');
  });
  it('Pays-Bas : les Européens doivent travailler, les autres avoir un titre durable', () => {
    expect(aid(at({ home: 'NL', study: 'NL' }), 'nl_basis').verdict).toBe('oui');
    expect(aid(at({ home: 'FR', study: 'NL' }), 'nl_basis').verdict).toBe('non');
    expect(aid(at({ home: 'FR', study: 'NL', hasJob: true }), 'nl_basis').verdict).toBe('oui');
    expect(aid(at({ home: 'MA', study: 'NL', hasJob: true }), 'nl_basis').verdict).toBe('non');
    expect(aid(at({ home: 'MA', study: 'NL', settled: true }), 'nl_basis').verdict).toBe('oui');
    expect(aid(at({ home: 'NL', study: 'NL', age: 30 }), 'nl_basis').verdict).toBe('non');
    expect(at({ home: 'NL', study: 'NL', livesAway: true }).total.max).toBe(3894);
  });
  it('États-Unis : la bourse Pell est fermée aux étudiants étrangers, pas l’aide de l’université', () => {
    const r = at({ home: 'MA', study: 'US' });
    expect(aid(r, 'us_pell').verdict).toBe('non'); expect(aid(r, 'us_college').verdict).toBe('a_verifier');
    expect(aid(at({ home: 'US', study: 'US', level: 'M1' }), 'us_pell').verdict).toBe('non');
  });
  it('Canada, Irlande et Australie : type d’établissement, revenu et âge', () => {
    expect(aid(at({ home: 'CA', study: 'CA', publicUni: false }), 'ca_grant').verdict).toBe('non');
    expect(aid(at({ home: 'IE', study: 'IE', householdIncome: 130_000 }), 'ie_susi').verdict).toBe('non');
    const young = at({ home: 'AU', study: 'AU', age: 20 }), older = at({ home: 'AU', study: 'AU', age: 25 });
    expect([aid(young, 'au_youth').verdict, aid(young, 'au_austudy').verdict]).toEqual(['a_verifier', 'non']);
    expect([aid(older, 'au_youth').verdict, aid(older, 'au_austudy').verdict]).toEqual(['non', 'a_verifier']);
  });
  it('pays visé : seulement ce qui est ouvert à quelqu’un qui arrive', () => {
    const r = at({ home: 'MA', study: 'MA', studyAbroad: true, target: 'DE', nextStage: 'master', settled: true, hasJob: true });
    expect(r.target.map((a) => a.key)).toEqual(['de_stipendium']);
    expect(at({ home: 'MA', study: 'MA', target: 'DE' }).target).toEqual([]);
  });
  it('n’annonce un total que pour des aides sûres', () => {
    for (const study of Object.keys(STATE_AID)) for (const home of [study, 'MA']) {
      const r = at({ home, study });
      expect(r.coverage).toBe('detail');
      if (!['NL', 'IT'].includes(study)) expect(r.total.max, study).toBe(0);
    }
  });
});
describe('langues', () => {
  it('chaque pays a un nom dans chaque langue, et se trouve dans cette langue', () => {
    for (const lang of LANGS) { setLang(lang); for (const c of COUNTRIES) expect(countryName(c), `${lang} ${c}`).toMatch(/\p{L}/u); expect(searchCountries(countryName('DE'))[0]).toBe('DE'); }
    setLang('ar'); expect(countryName('MA')).toBe('المغرب'); expect(searchCountries('ألمانيا')).toContain('DE');
  });
  it('chaque destination a ses liens officiels en https', () => { for (const d of Object.values(DESTINATIONS)) for (const u of [d.site, d.visa]) expect(u).toMatch(/^https:\/\//); });
});
