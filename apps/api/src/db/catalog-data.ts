import { COUNTRY_NAMES, DICTIONARY, LANGS, NATIONAL_AID, SCHOLARSHIPS, STATE_AID, tr, type Lang } from '@educonnect/core';
import { EN_DEALS, EN_OPPORTUNITIES } from './catalog-en';
import { CATALOG } from './catalog-lang';
import type { Translation, deals, opportunities, places } from './index';

type Opp = Omit<typeof opportunities.$inferInsert, 'rank' | 'verifiedOn'>;
type Deal = Omit<typeof deals.$inferInsert, 'rank' | 'verifiedOn'>;

/** Date à laquelle ces fiches ont été relues avec leur source. */
export const CHECKED_ON = '2026-12-22';
const SP = 'https://www.service-public.gouv.fr/particuliers/vosdroits';

/** L'ordre de la liste est l'ordre d'affichage par défaut. */
const OWN: Opp[] = [
  {
    slug: 'bourse-criteres-sociaux', countries: ['FR'], kind: 'aide', aidKey: 'bourse', title: 'Bourse sur critères sociaux', provider: 'Crous',
    summary: 'L’aide principale. Elle dépend du revenu de vos parents, de la distance et du nombre d’enfants à charge.',
    amountLabel: 'de 1 454 à 6 335 € par an', url: `${SP}/F12216`,
    deadlineNote: 'La demande pour 2027-2028 devrait ouvrir du 1er mars au 31 mai 2027. Pour 2026-2027, un dossier tardif reste étudié.',
    body: 'La bourse est versée sur dix mois. Huit échelons existent, de 0 bis à 7. Elle ouvre aussi l’exonération des frais d’inscription et de la CVEC.\n\nSi votre situation a changé depuis le dernier avis d’imposition (séparation, chômage, décès, retraite), dites-le : le Crous peut retenir des revenus plus récents.',
    steps: ['Créez votre compte sur messervices.etudiant.gouv.fr.', 'Remplissez le dossier social étudiant avec l’avis d’imposition de vos parents.', 'Ajoutez toutes les formations que vous visez, même incertaines.', 'Répondez aux demandes de pièces du Crous.', 'Confirmez votre inscription à la rentrée pour déclencher le paiement.'],
    documents: ['Avis d’imposition des parents (revenus de l’année N-2)', 'Certificats de scolarité des frères et sœurs dans le supérieur', 'RIB à votre nom', 'Titre de séjour, si vous êtes concerné'],
    tags: ['bourse', 'crous', 'dse'],
  },
  {
    slug: 'aide-ponctuelle-crous', countries: ['FR'], kind: 'aide', aidKey: 'aide_ponctuelle', title: 'Aide spécifique ponctuelle', provider: 'Crous',
    summary: 'Un coup dur, un loyer impossible à payer, plus de quoi manger. Ouverte aux non-boursiers et aux étudiants étrangers.',
    amountLabel: 'jusqu’à 3 071 € par demande', url: `${SP}/F34073`, deadlineNote: 'Toute l’année.',
    body: 'Une assistante sociale du Crous prépare le dossier avec vous. Une commission décide ensuite, de façon anonyme. En cas d’urgence, le directeur du Crous peut autoriser un versement anticipé.\n\nVous devez avoir moins de 35 ans au 1er septembre, sauf handicap reconnu.',
    steps: ['Prenez rendez-vous avec le service social de votre Crous.', 'Expliquez la situation et apportez vos justificatifs.', 'La commission examine le dossier.', 'L’aide est versée en une fois.'],
    documents: ['Carte étudiante ou certificat de scolarité', 'Trois derniers relevés de compte', 'Quittance de loyer', 'Tout justificatif de la difficulté'],
    tags: ['urgence', 'crous', 'social', 'non boursier'],
  },
  {
    slug: 'aide-logement-caf', countries: ['FR'], kind: 'aide', aidKey: 'logement', title: 'Aide au logement (APL ou ALS)', provider: 'Caf',
    summary: 'Une partie du loyer payée chaque mois, y compris en résidence Crous et en colocation.',
    amountLabel: 'calculée par la Caf', url: 'https://www.caf.fr', deadlineNote: 'Dès l’emménagement : l’aide n’est pas rétroactive.',
    body: 'Le montant dépend du loyer, de la ville et de vos ressources. Le simulateur de la Caf donne une estimation.\n\nDepuis le 1er juillet 2026, les étudiants hors Union européenne, Espace économique européen et Suisse doivent être boursiers sur critères sociaux pour y avoir droit. Des exceptions existent pour les alternants et les salariés.\n\nAttention : si vous touchez l’aide en votre nom, vos parents ne peuvent plus vous compter dans leurs propres prestations familiales. Comparez avant de demander.',
    steps: ['Simulez votre aide sur caf.fr.', 'Créez votre compte allocataire.', 'Remplissez la demande avec votre bail.', 'Demandez à votre propriétaire de confirmer le loyer.'],
    documents: ['Bail signé', 'RIB à votre nom', 'Pièce d’identité ou titre de séjour', 'Notification de bourse, si vous en avez une'],
    tags: ['logement', 'loyer', 'apl', 'caf'],
  },
  {
    slug: 'mobilite-parcoursup', countries: ['FR'], kind: 'aide', aidKey: 'mobilite_parcoursup', title: 'Aide à la mobilité Parcoursup', provider: 'Crous',
    summary: 'Pour les nouveaux bacheliers, boursiers au lycée, qui étudient hors de leur académie.',
    amountLabel: '500 €, une fois', url: `${SP}/F34643`, deadline: '2027-01-15', deadlineNote: 'Clôture le 15 janvier 2027 pour la rentrée 2026.',
    body: 'Il faut avoir touché une bourse de lycée en 2025-2026 et avoir accepté sur Parcoursup une formation hors de votre académie. L’aide se cumule avec la bourse, l’aide au mérite et les aides du Crous.',
    steps: ['Connectez-vous à messervices.etudiant.gouv.fr.', 'Ouvrez la rubrique de l’aide à la mobilité Parcoursup.', 'Joignez vos justificatifs.', 'Le Crous de votre ville d’études verse l’aide.'],
    documents: ['Notification de bourse de lycée 2025-2026', 'Certificat de scolarité', 'RIB à votre nom'], tags: ['mobilité', 'parcoursup', 'bac'],
  },
  {
    slug: 'sante-solidaire', countries: ['FR'], kind: 'aide', aidKey: 'c2s', title: 'Complémentaire santé solidaire', provider: 'Assurance maladie',
    summary: 'Une mutuelle gratuite, ou à moins d’un euro par jour, si vos ressources sont faibles.',
    amountLabel: 'gratuite sous 10 421 € par an', url: `${SP}/F1085`, deadlineNote: 'Toute l’année.',
    body: 'Pour une personne seule en métropole, elle est gratuite sous 10 421 € par an et payante, à petit prix, jusqu’à 14 069 €. Ces plafonds valent jusqu’au 31 mars 2027.\n\nAvant 25 ans, vous pouvez la demander seul si vous ne vivez plus chez vos parents, si vous déclarez vos impôts séparément et si vous ne touchez pas de pension d’eux. Sinon, la demande concerne tout le foyer.',
    steps: ['Vérifiez votre droit sur mesdroitssociaux.gouv.fr.', 'Faites la demande depuis votre compte ameli.', 'Gardez votre attestation et montrez-la aux médecins.'],
    documents: ['Avis d’imposition', 'Justificatifs de ressources des 12 derniers mois', 'Justificatif de domicile'], tags: ['santé', 'mutuelle'],
  },
  {
    slug: 'sante-psy', countries: ['FR'], kind: 'aide', title: 'Santé Psy Étudiant', provider: 'Ministère de l’Enseignement supérieur',
    summary: 'Des séances avec un psychologue près de chez vous, sans avancer d’argent.',
    amountLabel: 'gratuit', url: 'https://santepsy.etudiant.gouv.fr', deadlineNote: 'Toute l’année.',
    body: 'Le dispositif s’adresse à tous les étudiants. Le site donne la liste des psychologues partenaires et le nombre de séances prises en charge.\n\nSi vous n’allez pas bien maintenant, le 3114 répond jour et nuit, gratuitement.',
    steps: ['Cherchez un psychologue partenaire sur le site.', 'Appelez-le pour prendre rendez-vous.', 'Présentez votre carte étudiante.'], documents: ['Carte étudiante ou certificat de scolarité'], tags: ['santé', 'psychologue', 'écoute'],
  },
  {
    slug: 'visale', countries: ['FR'], kind: 'aide', aidKey: 'visale', title: 'Garantie Visale', provider: 'Action Logement',
    summary: 'Un garant gratuit pour louer, quand vos parents ne peuvent pas se porter caution.',
    amountLabel: 'gratuite', url: 'https://www.visale.fr', deadlineNote: 'Avant de signer le bail.',
    body: 'Pour un étudiant sans revenu à justifier, le loyer charges comprises ne doit pas dépasser 1 000 € en Île-de-France, 840 € dans les grandes agglomérations, et 680 € ailleurs.\n\nVisale paie le propriétaire en cas d’impayé, mais vous devez ensuite rembourser.',
    steps: ['Créez votre compte sur visale.fr.', 'Obtenez votre visa.', 'Donnez-le au propriétaire, qui finalise le contrat avant la signature du bail.'],
    documents: ['Pièce d’identité ou titre de séjour', 'Carte étudiante ou certificat de scolarité'], tags: ['logement', 'garant', 'caution'],
  },
  {
    slug: 'allocation-annuelle', countries: ['FR'], kind: 'aide', aidKey: 'allocation_annuelle', title: 'Allocation spécifique annuelle', provider: 'Crous',
    summary: 'L’équivalent d’une bourse pour ceux qui n’y ont pas droit : rupture familiale, indépendance, reprise d’études.',
    amountLabel: 'de 1 454 à 6 335 € par an', url: `${SP}/F1024`, deadlineNote: 'Le plus tôt possible dans l’année.',
    body: 'Elle vise des difficultés qui durent. Elle ne se cumule pas avec la bourse sur critères sociaux, mais se cumule avec l’aide ponctuelle, l’aide au mérite et la mobilité internationale.',
    steps: ['Remplissez d’abord un dossier social étudiant.', 'Prenez rendez-vous avec une assistante sociale du Crous.', 'Présentez votre situation : elle rédige le rapport pour la commission.'],
    documents: ['Avis d’imposition personnel', 'Justificatif de logement', 'Pièces qui prouvent la rupture ou l’indépendance'], tags: ['crous', 'social', 'rupture familiale'],
  },
  {
    slug: 'merite', countries: ['FR'], kind: 'aide', aidKey: 'merite', title: 'Aide au mérite', provider: 'Crous',
    summary: 'Un complément pour les boursiers qui ont eu la mention très bien au bac.', amountLabel: '900 € par an', url: `${SP}/F1010`, deadlineNote: 'Attribuée automatiquement.',
    body: 'Le rectorat transmet la liste des mentions au Crous. Si l’aide n’apparaît pas sur votre notification, signalez-le avec votre relevé de notes du bac.',
    steps: ['Vérifiez votre notification de bourse.', 'Si l’aide manque, écrivez au Crous avec votre relevé de notes.'], documents: ['Relevé de notes du bac'], tags: ['bourse', 'mention', 'bac'],
  },
  {
    slug: 'mobilite-master', countries: ['FR'], kind: 'aide', aidKey: 'mobilite_master', title: 'Aide à la mobilité en master', provider: 'Crous',
    summary: 'Pour les boursiers qui changent de région académique entre la licence et le M1.', amountLabel: '1 000 €, une fois', url: `${SP}/F34343`, deadlineNote: 'À la rentrée du M1.',
    body: 'Aucune demande séparée n’est à faire : transmettez vos justificatifs au Crous et l’aide arrive avec la bourse.',
    steps: ['Vérifiez que votre dossier social étudiant est à jour.', 'Envoyez votre réussite en licence et votre certificat d’inscription en M1.'], documents: ['Attestation de réussite de la licence', 'Certificat d’inscription en M1'], tags: ['mobilité', 'master'],
  },
  {
    slug: 'mobilite-internationale', countries: ['FR'], kind: 'aide', aidKey: 'mobilite_internationale', title: 'Aide à la mobilité internationale', provider: 'Votre établissement',
    summary: 'Pour les boursiers qui partent étudier ou faire un stage à l’étranger.', amountLabel: 'jusqu’à 4 000 € par an', url: `${SP}/F380`, deadlineNote: 'Selon votre établissement, avant le départ.',
    body: 'Le nombre d’aides est limité et chaque établissement choisit les bénéficiaires. Elle peut s’ajouter à Erasmus+.',
    steps: ['Renseignez-vous au service des relations internationales.', 'Déposez le dossier avec votre projet.', 'Gardez une preuve de votre présence sur place.'], documents: ['Projet de séjour', 'Accord de l’établissement d’accueil', 'Notification de bourse'], tags: ['international', 'stage', 'étranger'],
  },
  {
    slug: 'erasmus-plus', kind: 'aide', title: 'Erasmus+', provider: 'Union européenne',
    summary: 'Une bourse pour étudier ou faire un stage dans un autre pays, sans payer de frais d’inscription là-bas.', amountLabel: 'selon le pays', url: 'https://erasmus-plus.ec.europa.eu', deadlineNote: 'Souvent entre janvier et mars pour la rentrée suivante. Votre université fixe la date.',
    body: 'Le montant dépend du pays d’accueil. Un complément existe pour les étudiants qui ont moins de moyens. Des universités hors d’Europe participent aussi, par des partenariats.',
    steps: ['Repérez les universités partenaires de la vôtre.', 'Vérifiez le niveau de langue demandé.', 'Déposez votre candidature au service international.'], documents: ['Relevés de notes', 'Lettre de motivation', 'Attestation de langue'], tags: ['international', 'europe', 'échange'],
  },
  {
    slug: 'mobili-jeune', countries: ['FR'], kind: 'aide', aidKey: 'mobili_jeune', title: 'Mobili-Jeune', provider: 'Action Logement',
    summary: 'Une partie du loyer payée aux alternants de moins de 30 ans.', amountLabel: 'jusqu’à 100 € par mois', url: `${SP}/F33173`, deadlineNote: 'L’enveloppe annuelle est limitée : faites-la tôt.',
    body: 'De 10 à 100 € par mois pendant 11 mois au plus par année de formation. Le montant dépend de ce qu’il vous reste à payer après l’aide au logement, et votre salaire ne doit pas dépasser 120 % du Smic.',
    steps: ['Testez votre éligibilité sur le site d’Action Logement.', 'Demandez d’abord l’aide au logement de la Caf.', 'Déposez le dossier en ligne.'], documents: ['Contrat d’alternance', 'Bail et quittance', 'Dernier bulletin de salaire', 'Notification de la Caf'], tags: ['alternance', 'logement', 'loyer'],
  },
  {
    slug: 'exoneration-cvec', countries: ['FR'], kind: 'aide', aidKey: 'exoneration', title: 'Ne pas payer les frais d’inscription', provider: 'Université et Crous',
    summary: 'Les boursiers ne paient ni les droits d’inscription à l’université publique, ni la CVEC.', amountLabel: '283 € en licence', url: 'https://cvec.etudiant.gouv.fr', deadlineNote: 'Au moment de l’inscription, ou en remboursement.',
    body: 'En 2026-2027, les droits sont de 178 € en licence et la CVEC de 105 €. Si votre bourse est accordée après votre inscription, demandez le remboursement des deux.',
    steps: ['Téléchargez votre notification de bourse.', 'Obtenez votre attestation CVEC par exonération.', 'Présentez les deux à la scolarité.'], documents: ['Notification conditionnelle ou définitive de bourse'], tags: ['inscription', 'cvec', 'boursier'],
  },
  {
    slug: 'pret-garanti', countries: ['FR'], kind: 'aide', aidKey: 'pret', title: 'Prêt étudiant garanti par l’État', provider: 'Bpifrance et banques',
    summary: 'Un prêt sans caution parentale. C’est une dette : épuisez d’abord les aides.', amountLabel: 'jusqu’à 20 000 € à rembourser', url: `${SP}/F986`, deadlineNote: 'Le nombre de prêts par an est limité.',
    body: 'Il faut être majeur, avoir moins de 28 ans et être français ou ressortissant de l’Espace économique européen. L’État garantit 70 % du prêt, mais la banque fixe le taux et peut refuser. Ce n’est pas un prêt à taux zéro.',
    steps: ['Demandez l’attestation de pré-éligibilité à Bpifrance.', 'Comparez les taux des banques partenaires.', 'Choisissez un remboursement différé si vous n’avez pas de revenu.'], documents: ['Certificat de scolarité', 'Pièce d’identité', 'Attestation Bpifrance'], tags: ['prêt', 'banque'],
  },
  {
    slug: 'ma-minhaty', countries: ['MA'], kind: 'aide', aidKey: 'ma_minhaty', title: 'Bourse Minhaty', provider: 'Onousc',
    summary: 'La bourse de l’État pour les nouveaux bacheliers de familles modestes, versée en trois tranches.', amountLabel: 'de 3 167 à 6 334 DH par an', url: 'https://www.minhaty.ma',
    deadlineNote: 'La campagne 2026-2027 a fermé le 18 octobre 2026. La prochaine devrait ouvrir mi-juillet 2027.',
    body: 'Il faut avoir moins de 26 ans au moment du bac, être inscrit dans le supérieur public ou la formation professionnelle, et que toute la famille soit au Registre national de la population (RNP) et au Registre social unifié (RSU). C’est l’indice du RSU qui décide.\n\nBeaucoup de dossiers échouent parce que l’inscription au RSU a commencé trop tard. Faites-la au printemps.',
    steps: ['Inscrivez toute la famille au RNP, puis au RSU.', 'Créez un compte sur minhaty.ma avec votre numéro Massar.', 'Remplissez la demande entre juillet et octobre.', 'Suivez le résultat sur le même site.', 'Retirez votre carte de bourse.'],
    documents: ['Numéro Massar', 'Carte nationale', 'Numéro RNP de chaque membre de la famille', 'Code RSU du foyer'], tags: ['bourse', 'onousc', 'rsu'],
  },
  {
    slug: 'ma-cite', countries: ['MA'], kind: 'aide', aidKey: 'ma_cite', title: 'Chambre en cité universitaire', provider: 'Onousc',
    summary: 'Une chambre au tarif de l’État pour les étudiants du public dont la famille habite dans une autre ville.', amountLabel: '40 DH par mois', url: 'https://logement.onousc.ma',
    deadlineNote: 'En 2026, les demandes étaient ouvertes du 20 août au 25 septembre. Elles sont séparées de la bourse.',
    body: 'Il faut être marocain, avoir 26 ans au plus, ne pas avoir d’emploi rémunéré et étudier dans un établissement public sans internat. Les places vont d’abord aux familles modestes.',
    steps: ['Créez votre compte sur logement.onousc.ma avec votre numéro Massar.', 'Remplissez la demande et choisissez la cité.', 'Consultez les listes publiées.', 'Confirmez votre place et payez le loyer à l’arrivée.'],
    documents: ['Carte nationale', 'Certificat d’inscription', 'Justificatif de domicile de la famille', 'Photos'], tags: ['logement', 'onousc'],
  },
  {
    slug: 'ma-resto', countries: ['MA'], kind: 'aide', aidKey: 'ma_resto', title: 'Restaurant universitaire', provider: 'Onousc',
    summary: 'Un déjeuner ou un dîner complet au tarif de l’État, ouvert aussi aux non-résidents.', amountLabel: '1,40 DH le repas', url: 'https://www.onousc.ma',
    deadlineNote: 'Toute l’année, sauf le dimanche et les jours fériés.', body: 'Deux repas par jour. Les non-résidents demandent l’accès au restaurant lui-même.',
    steps: ['Allez au restaurant de la cité universitaire.', 'Déposez votre demande et les copies de vos papiers.', 'Achetez vos tickets au guichet.'],
    documents: ['Copie du certificat d’inscription', 'Copie de la carte nationale', 'Demande manuscrite'], tags: ['repas', 'onousc'],
  },
  { slug: 'fun-mooc', kind: 'cours', title: 'FUN MOOC', provider: 'France Université Numérique', summary: 'Des cours en ligne gratuits créés par les universités et grandes écoles françaises.', amountLabel: 'gratuit', url: 'https://www.fun-mooc.fr', tags: ['université', 'français'] },
  { slug: 'openclassrooms', kind: 'cours', title: 'Cours OpenClassrooms', provider: 'OpenClassrooms', summary: 'Informatique, gestion, design : les cours en ligne se suivent gratuitement. Les parcours diplômants sont payants.', amountLabel: 'cours gratuits', url: 'https://openclassrooms.com/fr', tags: ['informatique', 'français'] },
  { slug: 'college-de-france', kind: 'cours', title: 'Cours du Collège de France', provider: 'Collège de France', summary: 'Les cours complets des professeurs, en vidéo et en audio, dans toutes les disciplines.', amountLabel: 'gratuit', url: 'https://www.college-de-france.fr', tags: ['sciences', 'histoire', 'philosophie', 'français'] },
  { slug: 'cs50', kind: 'cours', title: 'CS50, introduction à l’informatique', provider: 'Université Harvard', summary: 'Le cours d’informatique de première année de Harvard, avec exercices corrigés automatiquement.', amountLabel: 'gratuit', url: 'https://cs50.harvard.edu/x/', tags: ['informatique', 'anglais'] },
  { slug: 'microsoft-learn', kind: 'cours', title: 'Microsoft Learn', provider: 'Microsoft', summary: 'Des parcours pas à pas sur le cloud, les données et l’intelligence artificielle.', amountLabel: 'gratuit', url: 'https://learn.microsoft.com/fr-fr/training/', tags: ['cloud', 'données', 'ia'] },
  { slug: 'kaggle-learn', kind: 'cours', title: 'Kaggle Learn', provider: 'Kaggle', summary: 'Python, SQL et machine learning en leçons courtes, à faire directement dans le navigateur.', amountLabel: 'gratuit', url: 'https://www.kaggle.com/learn', tags: ['données', 'python', 'ia', 'anglais'] },
  { slug: 'khan-academy', kind: 'cours', title: 'Khan Academy', provider: 'Khan Academy', summary: 'Maths, sciences et économie depuis les bases, dans des dizaines de langues.', amountLabel: 'gratuit', url: 'https://www.khanacademy.org', tags: ['maths', 'sciences'] },
  { slug: 'mit-ocw', kind: 'cours', title: 'MIT OpenCourseWare', provider: 'MIT', summary: 'Les cours, exercices et examens de plus de 2 000 enseignements du MIT.', amountLabel: 'gratuit', url: 'https://ocw.mit.edu', tags: ['informatique', 'sciences', 'ingénierie', 'anglais'] },
  { slug: 'pix', countries: ['FR'], kind: 'certification', title: 'Certification Pix', provider: 'Pix', summary: 'La référence française pour prouver vos compétences numériques. Souvent proposée par votre université.', amountLabel: 'test gratuit', url: 'https://pix.fr', tags: ['numérique', 'français'], body: 'S’entraîner est gratuit pour tous. Pour passer la certification, demandez à votre université si elle est centre agréé.' },
  { slug: 'freecodecamp', kind: 'certification', title: 'Certifications freeCodeCamp', provider: 'freeCodeCamp', summary: 'Développement web, Python, données : des certifications obtenues en réalisant des projets.', amountLabel: 'gratuit', url: 'https://www.freecodecamp.org', tags: ['informatique', 'web', 'python', 'anglais'] },
  { slug: 'google-skillshop', kind: 'certification', title: 'Google Skillshop', provider: 'Google', summary: 'Les certifications Google Ads et Analytics, utiles pour un stage en marketing.', amountLabel: 'gratuit', url: 'https://skillshop.withgoogle.com', tags: ['marketing', 'données'] },
  { slug: 'cisco-netacad', kind: 'certification', title: 'Cisco Networking Academy', provider: 'Cisco', summary: 'Réseaux et cybersécurité, avec badges à l’issue des cours d’initiation.', amountLabel: 'cours d’initiation gratuits', url: 'https://www.netacad.com', tags: ['réseaux', 'cybersécurité'] },
  { slug: 'github-pack', kind: 'logiciel', title: 'GitHub Student Developer Pack', provider: 'GitHub', summary: 'GitHub Pro, l’assistant Copilot, un crédit Azure de 100 $ et des dizaines d’outils pour les étudiants vérifiés.', amountLabel: 'gratuit', url: 'https://education.github.com/pack', tags: ['informatique', 'code'], steps: ['Créez un compte GitHub.', 'Ajoutez votre adresse universitaire.', 'Envoyez un justificatif de scolarité.', 'Attendez la validation, puis activez chaque offre.'], documents: ['Adresse universitaire', 'Carte étudiante ou certificat de scolarité'] },
  { slug: 'jetbrains', kind: 'logiciel', title: 'Éditeurs JetBrains', provider: 'JetBrains', summary: 'IntelliJ, PyCharm, WebStorm et les autres, gratuits pour un usage non commercial. À renouveler chaque année.', amountLabel: 'gratuit', url: 'https://www.jetbrains.com/community/education/', tags: ['informatique', 'code'] },
  { slug: 'figma-education', kind: 'logiciel', title: 'Figma Education', provider: 'Figma', summary: 'La formule professionnelle de Figma et FigJam pour les étudiants et les enseignants.', amountLabel: 'gratuit', url: 'https://www.figma.com/education/', tags: ['design'] },
  { slug: 'notion-education', kind: 'logiciel', title: 'Notion pour les étudiants', provider: 'Notion', summary: 'La formule Plus pour un espace à une personne, avec votre adresse universitaire.', amountLabel: 'gratuit', url: 'https://www.notion.com/product/notion-for-education', tags: ['notes', 'organisation'] },
  { slug: 'autodesk-education', kind: 'logiciel', title: 'Autodesk Education', provider: 'Autodesk', summary: 'AutoCAD, Revit, Fusion et Maya pour les étudiants dont le statut est vérifié.', amountLabel: 'gratuit', url: 'https://www.autodesk.com/fr/education/edu-software/overview', tags: ['architecture', 'ingénierie', '3d'] },
  { slug: 'office-365-education', kind: 'logiciel', title: 'Office 365 Éducation', provider: 'Microsoft', summary: 'Word, Excel, PowerPoint et Teams en ligne si votre établissement est inscrit.', amountLabel: 'gratuit', url: 'https://www.microsoft.com/fr-fr/education/products/office', tags: ['bureautique'] },
];

const OWN_DEALS: Deal[] = [
  { slug: 'repas-1-euro', countries: ['FR'], category: 'repas', title: 'Repas complet au restaurant universitaire', company: 'Crous', offerLabel: '1 €', priceCents: 100, regularPriceCents: 330, url: 'https://www.etudiant.gouv.fr/fr/comment-beneficier-du-repas-crous-1-eu-3123', summary: 'Un plat et deux accompagnements pour tous les étudiants, sans condition de revenu, depuis le 4 mai 2026.', conditions: ['Compte Izly activé ou carte étudiante', 'Un repas à 1 € par service', 'Apprentis, doctorants et services civiques inclus'] },
  { slug: 'carte-avantage-jeune', countries: ['FR'], category: 'transport', title: 'Carte Avantage Jeune', company: 'SNCF', offerLabel: '-30 %', priceCents: 4900, url: 'https://www.sncf-connect.com/train/carte-abonnement-train/jeune', summary: '30 % de réduction toute l’année sur les TGV INOUI et Intercités. La carte coûte 49 € par an, avec des promotions régulières.', conditions: ['De 12 à 27 ans', 'Ne s’applique pas aux trains OUIGO'] },
  { slug: 'imagine-r', countries: ['FR'], category: 'transport', title: 'Forfait Imagine R Étudiant', company: 'Île-de-France Mobilités', offerLabel: 'Forfait annuel', url: 'https://www.iledefrance-mobilites.fr/titres-et-tarifs/detail/forfait-imagine-r-etudiant', summary: 'Tous les transports d’Île-de-France à l’année. Certains départements remboursent une partie aux boursiers.', conditions: ['Moins de 26 ans au 1er septembre', 'Étudier ou habiter en Île-de-France'] },
  { slug: 'musees-moins-26', countries: ['FR'], category: 'culture', title: 'Musées et monuments nationaux', company: 'Ministère de la Culture', offerLabel: 'Gratuit', priceCents: 0, url: 'https://www.culture.gouv.fr', summary: 'Louvre, Orsay, Versailles, Arc de triomphe : les collections permanentes sont gratuites pour les jeunes résidents européens.', conditions: ['18 à 25 ans', 'Résider dans l’Union européenne', 'Certains musées demandent de réserver'] },
  { slug: 'spotify-etudiant', category: 'culture', title: 'Spotify Premium Étudiants', company: 'Spotify', offerLabel: 'Tarif étudiant', url: 'https://www.spotify.com/student/', summary: 'Un prix réduit dans la plupart des pays. Le premier mois est souvent offert si vous n’avez jamais essayé Premium.', conditions: ['Statut étudiant vérifié chaque année', 'Quatre ans au maximum'] },
  { slug: 'apple-education', category: 'tech', title: 'Tarif éducation sur Mac et iPad', company: 'Apple', offerLabel: 'Tarif réduit', url: 'https://www.apple.com/education/', summary: 'Un prix plus bas toute l’année pour les étudiants. Comparez avec le reconditionné, parfois moins cher.', conditions: ['Étudiant ou futur étudiant du supérieur'] },
  { slug: 'residence-crous', countries: ['FR'], category: 'logement', title: 'Chambre en résidence universitaire', company: 'Crous', offerLabel: 'Loyer modéré', url: 'https://trouverunlogement.lescrous.fr', summary: 'Les logements restés libres sont proposés en cours d’année, y compris aux non-boursiers.', conditions: ['Être inscrit dans le supérieur', 'Les places varient beaucoup selon les villes'] },
  { slug: 'ma-repas', countries: ['MA'], category: 'repas', title: 'Repas au restaurant universitaire', company: 'Onousc', offerLabel: '1,40 DH', url: 'https://www.onousc.ma', summary: 'Déjeuner ou dîner complet, sauf le dimanche et les jours fériés.', conditions: ['Carte étudiante ou carte du restaurant universitaire'] },
  { slug: 'isic', category: 'transport', title: 'Carte d’étudiant internationale ISIC', company: 'ISIC', offerLabel: 'Partout', url: 'https://www.isic.org', summary: 'Une carte étudiante reconnue dans plus de 130 pays, avec des réductions sur les transports, les musées et les logiciels. Son prix dépend du pays.', conditions: ['Étudiant à temps plein', 'Justificatif d’inscription'] },
  { slug: 'unidays', category: 'tech', title: 'UNiDAYS', company: 'UNiDAYS', offerLabel: 'Inscription gratuite', url: 'https://www.myunidays.com', summary: 'Des réductions étudiantes chez des centaines de marques, dans de nombreux pays, une fois votre statut vérifié.', conditions: ['Adresse universitaire ou justificatif d’inscription'] },
];

const scholarships: Opp[] = SCHOLARSHIPS.map((x) => ({
  slug: `monde-${x.key.replace(/_/g, '-')}`, kind: 'aide', aidKey: x.key, title: x.name, provider: x.provider.fr, summary: x.summary.fr, body: x.body.fr, amountLabel: x.amount.fr,
  url: x.url, deadline: x.deadline ?? null, deadlineNote: x.when.fr, tags: ['bourse', 'étranger', 'scholarship', ...x.hosts.map((h) => COUNTRY_NAMES[h]![1].toLowerCase())],
  documents: ['Passeport', 'Relevés de notes', 'CV', 'Lettre de motivation', 'Lettres de recommandation', 'Attestation de langue'],
  steps: ['Vérifiez les conditions pour votre pays sur le site officiel.', 'Notez la date qui s’applique à vous et demandez vos lettres de recommandation un mois avant.', 'Préparez les documents et faites relire votre lettre.', 'Envoyez la demande quelques jours avant la clôture.'],
  en: {
    provider: x.provider.en, summary: x.summary.en, body: x.body.en, amountLabel: x.amount.en, deadlineNote: x.when.en,
    documents: ['Passport', 'Transcripts', 'CV', 'Motivation letter', 'Recommendation letters', 'Language certificate'],
    steps: ['Check the conditions for your country on the official site.', 'Note the date that applies to you and ask for recommendation letters a month ahead.', 'Prepare the documents and have someone review your letter.', 'Submit a few days before the deadline.'],
  },
}));
const COLUMNS = ['title', 'summary', 'body', 'provider', 'amountLabel', 'deadlineNote', 'steps', 'documents', 'offerLabel', 'conditions'] as const satisfies (keyof Translation)[];
/** Toute traduction part du texte français, comme dans l'app. */
export const inCatalog = (lang: Lang, fr: string): string | undefined => {
  const i = Object.values(COUNTRY_NAMES).findIndex((n) => n[1] === fr);
  return CATALOG[lang]?.[fr] ?? DICTIONARY[lang]?.[fr] ?? (i < 0 ? undefined : Object.values(COUNTRY_NAMES)[i]?.[LANGS.indexOf(lang)]);
};
function translations(row: object): Partial<Record<Lang, Translation>> {
  return Object.fromEntries(LANGS.filter((l) => l !== 'fr' && l !== 'en').map((lang) => [lang, Object.fromEntries(COLUMNS.flatMap((c) => {
    const value = (row as Record<string, unknown>)[c];
    const found = typeof value === 'string' ? inCatalog(lang, value) : Array.isArray(value) && value.length ? value.map((x: string) => inCatalog(lang, x)) : undefined;
    return !found || (Array.isArray(found) && !found.every(Boolean)) ? [] : [[c, found] as [string, unknown]];
  }))]));
}
/** Même démarche pour toutes les aides d'un État. */
const national = {
  steps: ['Ouvrez le site officiel et vérifiez que vous remplissez les conditions.', 'Créez votre compte.', 'Remplissez la demande et gardez une copie.'], documents: ['Pièce d’identité', 'Preuve d’inscription ou d’admission', 'Justificatifs de revenus de la famille', 'Coordonnées bancaires'],
  en: { steps: ['Open the official site and check that you meet the conditions.', 'Create your account.', 'Fill in the application and keep a copy.'], documents: ['ID', 'Proof of enrolment or admission', 'Proof of family income', 'Bank details'] },
};
const states: Opp[] = Object.entries(STATE_AID).flatMap(([code, { aids }]) => aids.map((x) => ({
  ...national, slug: `aide-${x.key.replace(/_/g, '-')}`, countries: [code], kind: 'aide' as const, aidKey: x.key, title: x.name, provider: x.provider.fr, summary: x.about.fr, amountLabel: x.amount?.fr ?? null, url: x.url, deadlineNote: x.next.fr, tags: ['bourse', 'aide nationale'],
  en: { ...national.en, title: tr(x.name, 'en'), provider: x.provider.en, summary: x.about.en, ...(x.amount ? { amountLabel: x.amount.en } : {}), deadlineNote: x.next.en },
})));
const offices: Opp[] = Object.entries(NATIONAL_AID).map(([code, x]) => ({
  slug: `pays-${code.toLowerCase()}`, countries: [code], kind: 'aide', aidKey: `office_${code}`, title: x.name, provider: COUNTRY_NAMES[code]![1], summary: x.about.fr, amountLabel: x.amount?.fr ?? null, url: x.url,
  deadlineNote: 'Vérifiez la date sur le site officiel : elle change chaque année.', tags: ['bourse', 'aide nationale'],
  steps: national.steps, documents: national.documents,
  en: {
    provider: COUNTRY_NAMES[code]![0], summary: x.about.en, ...(x.amount ? { amountLabel: x.amount.en } : {}), deadlineNote: 'Check the date on the official site: it changes every year.',
    ...national.en,
  },
}));
/** Ce qui est en français, ou réservé à la France, passe après ce qui sert partout. */
const french = (o: Opp) => Number(!!o.tags?.includes('français'));
export const OPPORTUNITIES: Opp[] = [...OWN.filter((o) => o.kind === 'aide'), ...states, ...offices, ...scholarships, ...OWN.filter((o) => o.kind !== 'aide').sort((a, b) => french(a) - french(b))]
  .map((o) => ({ ...o, countries: o.countries ?? [], en: o.en ?? EN_OPPORTUNITIES[o.slug] ?? null, i18n: translations(o) }));
export const DEALS: Deal[] = OWN_DEALS.map((d) => ({ ...d, countries: d.countries ?? [], en: EN_DEALS[d.slug] ?? null, i18n: translations(d) }));

/**
 * Quelques restaurants parisiens pour essayer « autour de moi » sans import.
 * Coordonnées approximatives. `npm run import:crous` les remplace par la liste nationale officielle.
 */
export const PLACES: (typeof places.$inferInsert)[] = [
  { externalId: 'crous:exemple-bullier', name: 'Resto U’ Bullier', address: '39 avenue Georges Bernanos, 75005', city: 'Paris', lat: 48.84, lng: 2.337 },
  { externalId: 'crous:exemple-chatelet', name: 'Resto U’ Châtelet', address: '10 rue Jean Calvin, 75005', city: 'Paris', lat: 48.841, lng: 2.349 },
  { externalId: 'crous:exemple-mabillon', name: 'Resto U’ Mabillon', address: '3 rue Mabillon, 75006', city: 'Paris', lat: 48.852, lng: 2.335, hours: 'Du lundi au vendredi, 11 h 30 à 14 h' },
  { externalId: 'crous:exemple-garanciere', name: 'Resto U’ Garancière', address: '5 rue Garancière, 75006', city: 'Paris', lat: 48.85, lng: 2.335, hours: 'Du lundi au vendredi, 11 h 30 à 14 h. Brunch le dimanche' },
];
