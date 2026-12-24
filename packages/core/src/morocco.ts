import type { AidResult, NationalReport, Situation } from './eligibility';

/** Montants annuels de la bourse du premier cycle, en dirhams (Onousc, 2026-2027). */
export const MINHATY = { half: 3167, full: 6334 } as const;
const no = (base: Omit<AidResult, 'verdict' | 'reason'>, reason: string): AidResult => ({ ...base, verdict: 'non', reason, annual: null, amountLabel: '' });

function minhaty(s: Situation): AidResult {
  const base = {
    key: 'ma_minhaty', name: 'Bourse Minhaty', provider: 'Onousc', group: 'national' as const, countsInTotal: true, url: 'https://www.minhaty.ma',
    annual: { min: MINHATY.half, max: MINHATY.full }, amountLabel: 'de 3 167 à 6 334 DH par an',
    nextStep: 'La campagne 2026-2027 est close depuis le 18 octobre. La prochaine devrait ouvrir mi-juillet 2027, après le bac.',
  };
  if (s.home !== 'MA' && s.home !== '') return no(base, 'Réservée aux bacheliers dont la famille est inscrite aux registres marocains.');
  if (s.bourse === 'oui') return { ...base, verdict: 'oui', reason: 'Vous la touchez déjà. Elle est versée en trois tranches.', nextStep: 'Réussissez l’année et gardez votre inscription à jour pour la conserver.' };
  if (!s.publicUni) return no(base, 'Réservée à l’enseignement supérieur public et à la formation professionnelle.');
  if (s.level !== 'lycee' && s.level !== 'L1') return no(base, 'La demande se fait l’année du bac, pour l’année qui suit.');
  if (s.age >= 26) return no(base, 'Il faut avoir moins de 26 ans au moment du bac.');
  if (s.rsu === 'non') return { ...base, verdict: 'a_verifier', reason: 'Toute votre famille doit d’abord être inscrite au Registre social unifié (RSU).', nextStep: 'Inscrivez la famille au RNP, puis au RSU, dès maintenant : c’est ce qui bloque le plus de dossiers.' };
  if (s.level === 'L1') return { ...base, verdict: 'a_verifier', reason: 'Vous remplissiez les conditions d’âge et d’établissement. Tout dépend de votre indice au RSU et d’une demande faite avant le 18 octobre.', nextStep: 'Demande déjà faite ? Suivez-la sur minhaty.ma. Sinon, regardez les bourses à l’étranger et celles de votre université.' };
  return { ...base, verdict: 'a_verifier', reason: 'Vous pourrez la demander après le bac. Tout dépend de l’indice de votre famille au RSU.' };
}
function housing(s: Situation): AidResult {
  const base = {
    key: 'ma_cite', name: 'Chambre en cité universitaire', provider: 'Onousc', group: 'national' as const, countsInTotal: false, annual: null, url: 'https://logement.onousc.ma',
    amountLabel: '40 DH par mois', nextStep: 'Demande en ligne sur logement.onousc.ma. En 2026, elle était ouverte du 20 août au 25 septembre.',
  };
  if (s.home !== 'MA') return no(base, 'La procédure en ligne est réservée aux Marocains. Étudiant étranger ? Adressez-vous à l’Agence marocaine de coopération internationale.');
  if (!s.publicUni) return no(base, 'Réservée aux établissements publics sans internat.');
  if (s.age > 26) return no(base, 'Il faut avoir 26 ans au plus.');
  if (!s.farFromHome) return no(base, 'Réservée à ceux dont la famille habite hors de la ville d’études.');
  if ((s.monthlyIncome ?? 0) > 0 && s.hasJob) return no(base, 'Il ne faut pas avoir d’emploi rémunéré.');
  return { ...base, verdict: 'a_verifier', reason: 'Vous semblez remplir les conditions. Les places vont d’abord aux familles modestes.' };
}
function meals(s: Situation): AidResult {
  const base = {
    key: 'ma_resto', name: 'Restaurant universitaire', provider: 'Onousc', group: 'national' as const, countsInTotal: false, annual: null, url: 'https://www.onousc.ma',
    amountLabel: '1,40 DH le repas', nextStep: 'Demandez votre carte au restaurant de votre cité universitaire, avec votre certificat d’inscription et votre pièce d’identité.',
  };
  if (!s.publicUni) return { ...base, verdict: 'a_verifier', reason: 'Pensé pour les étudiants du public. Demandez à votre établissement s’il a un accord.' };
  return { ...base, verdict: 'oui', reason: 'Déjeuner et dîner, sauf le dimanche et les jours fériés. Ouvert aussi aux non-résidents.' };
}
export const morocco = (s: Situation): NationalReport => ({ currency: 'MAD', echelon: null, aids: [minhaty(s), housing(s), meals(s)] });
