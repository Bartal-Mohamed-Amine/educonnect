import { BOURSE_ANNUAL, chargePoints, echelonFor, type Echelon } from './bourse';
import { EEA } from './countries';
import type { AidResult, NationalReport, Situation } from './eligibility';
import { t } from './i18n';
import { money } from './money';

type Rule = (s: France, ctx: Context) => AidResult;
interface Context {
  /** true/false quand on sait, null quand on ne peut pas conclure. */
  boursier: boolean | null;
  echelon: Echelon | null;
}

const VISALE_RENT = { idf: 1000, grande_ville: 840, autre: 680 } as const;
const C2S_FREE = 10_421;
const C2S_PAID = 14_069;

const euros = (n: number) => money(n, 'EUR');
type France = Situation & { nationality: 'fr' | 'eee' | 'hors_eee' };
const nationality = (home: string): France['nationality'] => (home === 'FR' ? 'fr' : EEA.includes(home) ? 'eee' : 'hors_eee');

function bourseNationalityOk(s: France): boolean {
  return s.nationality !== 'hors_eee' || s.taxHomeTwoYears;
}

function context(s: France): Context {
  if (s.bourse === 'oui') return { boursier: true, echelon: s.echelon };
  if (s.status === 'alternant' || s.age >= 28 || !bourseNationalityOk(s)) {
    return { boursier: false, echelon: null };
  }
  if (s.householdIncome === null) return { boursier: s.bourse === 'non' ? false : null, echelon: null };
  const echelon = echelonFor(s.householdIncome, chargePoints(s));
  return { boursier: echelon !== null, echelon };
}

const bourse: Rule = (s, ctx) => {
  const base = {
    key: 'bourse', name: 'Bourse sur critères sociaux', provider: 'Crous', countsInTotal: true,
    url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F12216',
  };
  const no = (reason: string): AidResult => ({
    ...base, verdict: 'non', reason, annual: null, amountLabel: '',
    nextStep: 'Regardez l’aide spécifique du Crous, ouverte à plus de situations.',
  });
  if (s.bourse === 'oui') {
    const v = s.echelon ? BOURSE_ANNUAL[s.echelon] : null;
    return {
      ...base, verdict: 'oui', reason: 'Vous la touchez déjà. Pensez à la redemander chaque année.',
      annual: v ? { min: v, max: v } : { min: BOURSE_ANNUAL['0bis'], max: BOURSE_ANNUAL['7'] },
      amountLabel: v ? t`${euros(v)} par an` : 'de 1 454 à 6 335 € par an',
      nextStep: 'Refaites votre dossier social étudiant au printemps.',
    };
  }
  if (s.status === 'alternant') return no('Les alternants sont salariés : la bourse ne leur est pas ouverte.');
  if (s.age >= 28) return no('Une première demande doit être faite avant 28 ans, sauf exception.');
  if (!bourseNationalityOk(s)) {
    return no('Hors Espace économique européen, il faut un foyer fiscal rattaché en France depuis deux ans.');
  }
  if (s.householdIncome === null) {
    return {
      ...base, verdict: 'a_verifier', reason: 'Il manque le revenu brut global de votre foyer.',
      annual: null, amountLabel: 'de 1 454 à 6 335 € par an',
      nextStep: 'Prenez le dernier avis d’imposition de vos parents et complétez le simulateur.',
    };
  }
  const points = chargePoints(s);
  if (!ctx.echelon) {
    return no(t`Le revenu du foyer dépasse le plafond pour ${points} point${points > 1 ? 's' : ''} de charge.`);
  }
  const v = BOURSE_ANNUAL[ctx.echelon];
  return {
    ...base, verdict: 'oui',
    reason: t`Échelon estimé : ${ctx.echelon === '0bis' ? '0 bis' : ctx.echelon}, avec ${points} point${points > 1 ? 's' : ''} de charge.`,
    annual: { min: v, max: v }, amountLabel: t`${euros(v)} par an`,
    nextStep: 'Déposez un dossier social étudiant sur messervices.etudiant.gouv.fr.',
  };
};

const exoneration: Rule = (s, ctx) => {
  const licence = s.level === 'lycee' || s.level === 'L1' || s.level === 'L2' || s.level === 'L3';
  const base = {
    key: 'exoneration', name: 'Exonération des frais d’inscription et de la CVEC', provider: 'Université et Crous',
    countsInTotal: true, url: 'https://cvec.etudiant.gouv.fr',
    annual: licence ? { min: 283, max: 283 } : { min: 105, max: 105 },
    amountLabel: licence ? '283 € économisés' : 'au moins 105 € économisés',
    nextStep: 'Présentez votre notification de bourse à la scolarité. Déjà payé ? Demandez le remboursement.',
  };
  if (ctx.boursier) return { ...base, verdict: 'oui', reason: 'Les boursiers en université publique ne paient ni les droits ni la CVEC.' };
  if (ctx.boursier === null) return { ...base, verdict: 'a_verifier', reason: 'Dépend de votre droit à la bourse.' };
  return { ...base, verdict: 'non', annual: null, amountLabel: '', reason: 'Réservée aux boursiers.' };
};

const merite: Rule = (s, ctx) => {
  const base = {
    key: 'merite', name: 'Aide au mérite', provider: 'Crous', countsInTotal: true,
    annual: { min: 900, max: 900 }, amountLabel: '900 € par an',
    nextStep: 'Rien à demander : elle est ajoutée à votre bourse. Signalez-le au Crous si elle manque.',
    url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1010',
  };
  if (!s.bacTresBien) return { ...base, verdict: 'non', annual: null, amountLabel: '', reason: 'Demande une mention très bien au bac.' };
  if (ctx.boursier === false) return { ...base, verdict: 'non', annual: null, amountLabel: '', reason: 'Réservée aux boursiers.' };
  if (ctx.boursier === null) return { ...base, verdict: 'a_verifier', reason: 'Mention obtenue. Reste à confirmer la bourse.' };
  if (s.level === 'doctorat' || s.level === 'M1' || s.level === 'M2') {
    return { ...base, verdict: 'a_verifier', reason: 'Le nombre d’années est limité : vérifiez ce qu’il vous reste.' };
  }
  return { ...base, verdict: 'oui', reason: 'Boursier avec mention très bien.' };
};

const parcoursup: Rule = (s) => {
  const base = {
    key: 'mobilite_parcoursup', name: 'Aide à la mobilité Parcoursup', provider: 'Crous', countsInTotal: true,
    annual: { min: 500, max: 500 }, amountLabel: '500 €, une fois',
    nextStep: 'Demandez-la sur messervices.etudiant.gouv.fr jusqu’au 15 janvier 2027.',
    url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F34643',
  };
  if (s.level === 'L1' && s.bourseLyceeEtMobilite) {
    return { ...base, verdict: 'oui', reason: 'Boursier au lycée et inscrit hors de votre académie.' };
  }
  return { ...base, verdict: 'non', annual: null, amountLabel: '', reason: 'Réservée aux nouveaux bacheliers, boursiers au lycée, qui changent d’académie.' };
};

const mobiliteMaster: Rule = (s, ctx) => {
  const base = {
    key: 'mobilite_master', name: 'Aide à la mobilité en master', provider: 'Crous', countsInTotal: true,
    annual: { min: 1000, max: 1000 }, amountLabel: '1 000 €, une fois',
    nextStep: 'Envoyez au Crous votre réussite en licence et votre certificat d’inscription en M1.',
    url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F34343',
  };
  if (s.level !== 'M1' || !s.changeRegionMaster) {
    return { ...base, verdict: 'non', annual: null, amountLabel: '', reason: 'Réservée aux boursiers qui changent de région entre la licence et le M1.' };
  }
  if (ctx.boursier === false) return { ...base, verdict: 'non', annual: null, amountLabel: '', reason: 'Réservée aux boursiers.' };
  if (ctx.boursier === null) return { ...base, verdict: 'a_verifier', reason: 'Dépend de votre droit à la bourse.' };
  return { ...base, verdict: 'oui', reason: 'Boursier qui change de région académique pour le M1.' };
};

const international: Rule = (s, ctx) => {
  const base = {
    key: 'mobilite_internationale', name: 'Aide à la mobilité internationale', provider: 'Votre établissement', countsInTotal: true,
    annual: null, amountLabel: 'jusqu’à 4 000 € par an',
    nextStep: 'Contactez le service des relations internationales avant de partir.',
    url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F380',
  };
  if (!s.studyAbroad) return { ...base, verdict: 'non', amountLabel: '', reason: 'Vous n’avez pas prévu d’études ou de stage à l’étranger.' };
  if (ctx.boursier === false && !s.hardship) return { ...base, verdict: 'non', amountLabel: '', reason: 'Réservée aux boursiers et aux bénéficiaires d’une allocation annuelle.' };
  return { ...base, verdict: 'a_verifier', reason: 'L’établissement choisit les bénéficiaires et la durée.' };
};

const logement: Rule = (s, ctx) => {
  const base = {
    key: 'logement', name: 'Aide au logement (APL ou ALS)', provider: 'Caf', countsInTotal: false, annual: null,
    amountLabel: 'calculée par la Caf',
    nextStep: 'Faites la demande dès l’emménagement : elle n’est pas rétroactive.',
    url: 'https://www.caf.fr',
  };
  if (s.housing === 'parents') return { ...base, verdict: 'non', amountLabel: '', reason: 'Il faut payer un loyer, hors logement de vos parents.' };
  if (s.nationality === 'hors_eee' && s.status !== 'alternant') {
    if (ctx.boursier === false) {
      return { ...base, verdict: 'non', amountLabel: '', reason: 'Depuis le 1er juillet 2026, les étudiants hors Union européenne doivent être boursiers sur critères sociaux.' };
    }
    if (ctx.boursier === null) return { ...base, verdict: 'a_verifier', reason: 'Depuis juillet 2026, dépend de votre droit à la bourse sur critères sociaux.' };
  }
  return { ...base, verdict: 'oui', reason: 'Vous payez un loyer. Le montant dépend du logement et de la ville.' };
};

const mobiliJeune: Rule = (s) => {
  const base = {
    key: 'mobili_jeune', name: 'Mobili-Jeune', provider: 'Action Logement', countsInTotal: true,
    annual: { min: 110, max: 1100 }, amountLabel: 'de 10 à 100 € par mois, 11 mois',
    nextStep: 'Testez votre dossier sur le site d’Action Logement. L’enveloppe annuelle est limitée.',
    url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F33173',
  };
  if (s.status !== 'alternant') return { ...base, verdict: 'non', annual: null, amountLabel: '', reason: 'Réservée aux alternants.' };
  if (s.age >= 30) return { ...base, verdict: 'non', annual: null, amountLabel: '', reason: 'Réservée aux moins de 30 ans.' };
  if (s.housing === 'parents') return { ...base, verdict: 'non', annual: null, amountLabel: '', reason: 'Il faut payer un loyer.' };
  return { ...base, verdict: 'a_verifier', reason: 'Conditions d’âge et de contrat remplies. Votre salaire et votre employeur restent à vérifier.' };
};

const visale: Rule = (s) => {
  const cap = VISALE_RENT[s.zone];
  const base = {
    key: 'visale', name: 'Garantie Visale', provider: 'Action Logement', countsInTotal: false, annual: null,
    amountLabel: 'un garant gratuit',
    nextStep: 'Demandez votre visa sur visale.fr avant de signer le bail.', url: 'https://www.visale.fr',
  };
  if (s.housing === 'parents') return { ...base, verdict: 'non', amountLabel: '', reason: 'Utile seulement si vous louez un logement.' };
  if (s.age > 30) return { ...base, verdict: 'a_verifier', reason: 'Après 30 ans, l’accès dépend de votre emploi.' };
  if (s.rent !== null && s.rent > cap) return { ...base, verdict: 'non', amountLabel: '', reason: t`Votre loyer dépasse le plafond étudiant de ${euros(cap)} dans votre zone.` };
  if (s.rent === null) return { ...base, verdict: 'a_verifier', reason: t`Le loyer ne doit pas dépasser ${euros(cap)} charges comprises.` };
  return { ...base, verdict: 'oui', reason: t`Moins de 31 ans et loyer sous ${euros(cap)}.` };
};

const c2s: Rule = (s) => {
  const base = {
    key: 'c2s', name: 'Complémentaire santé solidaire', provider: 'Assurance maladie', countsInTotal: false, annual: null,
    amountLabel: 'mutuelle gratuite ou moins de 1 € par jour',
    nextStep: 'Faites la demande depuis votre compte ameli.',
    url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1085',
  };
  if (s.age < 25 && s.housing === 'parents') {
    return { ...base, verdict: 'a_verifier', reason: 'Avant 25 ans et chez vos parents, la demande se fait pour tout le foyer.' };
  }
  if (s.monthlyIncome === null) return { ...base, verdict: 'a_verifier', reason: 'Il manque vos ressources mensuelles.' };
  const yearly = s.monthlyIncome * 12;
  if (yearly > C2S_PAID) return { ...base, verdict: 'non', amountLabel: '', reason: t`Vos ressources dépassent ${euros(C2S_PAID)} par an.` };
  const label = yearly <= C2S_FREE ? 'mutuelle gratuite' : 'moins de 1 € par jour';
  if (s.age < 25) {
    return { ...base, verdict: 'a_verifier', amountLabel: label, reason: 'Ressources sous le plafond. Avant 25 ans, il faut aussi déclarer ses impôts seul.' };
  }
  return { ...base, verdict: 'oui', amountLabel: label, reason: t`Ressources sous ${euros(yearly <= C2S_FREE ? C2S_FREE : C2S_PAID)} par an.` };
};

const ponctuelle: Rule = (s) => {
  const base = {
    key: 'aide_ponctuelle', name: 'Aide spécifique ponctuelle', provider: 'Crous', countsInTotal: true, annual: null,
    amountLabel: 'jusqu’à 3 071 € par demande',
    nextStep: 'Prenez rendez-vous avec une assistante sociale du Crous. C’est confidentiel.',
    url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F34073',
  };
  if (s.age >= 35) return { ...base, verdict: 'non', amountLabel: '', reason: 'Réservée aux moins de 35 ans, sauf handicap reconnu.' };
  if (!s.hardship) return { ...base, verdict: 'non', amountLabel: '', reason: 'Prévue pour un coup dur. Gardez-la en tête, boursier ou non.' };
  return { ...base, verdict: 'a_verifier', reason: 'Ouverte à tous, boursiers ou non. Une commission décide du montant.' };
};

const annuelle: Rule = (s, ctx) => {
  const base = {
    key: 'allocation_annuelle', name: 'Allocation spécifique annuelle', provider: 'Crous', countsInTotal: true, annual: null,
    amountLabel: 'de 1 454 à 6 335 € par an',
    nextStep: 'Parlez-en à une assistante sociale du Crous, qui monte le dossier avec vous.',
    url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F1024',
  };
  if (ctx.boursier) return { ...base, verdict: 'non', amountLabel: '', reason: 'Ne se cumule pas avec la bourse.' };
  if (s.age >= 35) return { ...base, verdict: 'non', amountLabel: '', reason: 'Réservée aux moins de 35 ans, sauf exception.' };
  if (!s.hardship) return { ...base, verdict: 'non', amountLabel: '', reason: 'Prévue pour des difficultés qui durent.' };
  return { ...base, verdict: 'a_verifier', reason: 'Pour une rupture familiale, une indépendance avérée ou une reprise d’études.' };
};

const repas: Rule = () => ({
  key: 'repas', name: 'Repas à 1 €', provider: 'Crous', verdict: 'oui', annual: null, countsInTotal: false,
  reason: 'Ouvert à tous les étudiants et alternants depuis le 4 mai 2026, sans condition de revenu.',
  amountLabel: '1 € le repas', nextStep: 'Activez votre compte Izly, puis présentez votre carte étudiante.',
  url: 'https://www.etudiant.gouv.fr/fr/comment-beneficier-du-repas-crous-1-eu-3123',
});

const pret: Rule = (s) => {
  const base = {
    key: 'pret', name: 'Prêt étudiant garanti par l’État', provider: 'Bpifrance et banques', countsInTotal: false, annual: null,
    amountLabel: 'jusqu’à 20 000 € à rembourser',
    nextStep: 'Demandez l’attestation de pré-éligibilité à Bpifrance, puis comparez les taux.',
    url: 'https://www.service-public.gouv.fr/particuliers/vosdroits/F986',
  };
  if (s.age >= 28) return { ...base, verdict: 'non', amountLabel: '', reason: 'Réservé aux moins de 28 ans.' };
  if (s.age < 18) return { ...base, verdict: 'non', amountLabel: '', reason: 'Il faut être majeur.' };
  if (s.nationality === 'hors_eee') return { ...base, verdict: 'non', amountLabel: '', reason: 'Réservé aux Français et aux ressortissants de l’Espace économique européen.' };
  return { ...base, verdict: 'a_verifier', reason: 'Sans caution, mais la banque reste libre d’accepter. C’est une dette, avec intérêts.' };
};

const RULES: readonly Rule[] = [
  bourse, exoneration, merite, parcoursup, mobiliteMaster, logement, mobiliJeune, international,
  ponctuelle, annuelle, c2s, repas, visale, pret,
];

export function france(situation: Situation): NationalReport {
  const s: France = { ...situation, nationality: nationality(situation.home) };
  const ctx = context(s);
  return { currency: 'EUR', echelon: ctx.echelon, aids: RULES.map((rule) => rule(s, ctx)) };
}
