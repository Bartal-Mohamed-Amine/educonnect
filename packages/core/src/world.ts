import { AFRICA, COMMONWEALTH_DEVELOPING, EEA, type Country } from './countries';
import type { Text } from './i18n';

export type Stage = 'licence' | 'master' | 'doctorat';

export interface Scholarship {
  key: string; name: string; provider: Text; hosts: Country[]; stages: Stage[];
  /** Âge à ne pas dépasser, inclus, par niveau. Seulement quand la règle officielle a été relue. */
  maxAge?: Partial<Record<Stage, number>>;
  only?: Country[]; except?: Country[]; needsWork?: boolean;
  amount: Text; summary: Text; when: Text; body: Text; url: string; deadline?: string;
}

/** Bourses internationales. Relues le 22 décembre 2026. */
export const SCHOLARSHIPS: Scholarship[] = [
  {
    key: 'stipendium_hungaricum', name: 'Stipendium Hungaricum', hosts: ['HU'], stages: ['licence', 'master', 'doctorat'], except: ['HU'], deadline: '2027-01-15',
    provider: { fr: 'Gouvernement hongrois', en: 'Hungarian government' }, url: 'https://stipendiumhungaricum.hu',
    amount: { fr: 'scolarité gratuite et allocation', en: 'free tuition and allowance' },
    summary: { fr: 'Étudier en Hongrie sans frais de scolarité, avec une allocation, une aide au logement et une assurance.', en: 'Study in Hungary with no tuition fees, plus an allowance, housing help and insurance.' },
    when: { fr: 'Clôture le 15 janvier 2027 à 14 h, heure de Budapest. L’organisme de votre pays peut fermer plus tôt.', en: 'Closes on 15 January 2027 at 2 pm, Budapest time. The authority in your country may close earlier.' },
    body: { fr: 'Plus de cent pays et territoires partenaires participent. Vérifiez que le vôtre y figure : c’est son organisme qui vous nomme. L’allocation est modeste, environ 43 700 forints par mois en licence et en master, et ne couvre pas toute la vie sur place.', en: 'More than one hundred partner countries and territories take part. Check that yours is listed, because its authority nominates you. The allowance is modest, about 43,700 forints a month for bachelor’s and master’s students, and will not cover all living costs.' },
  },
  {
    key: 'turkiye', name: 'Türkiye Bursları', hosts: ['TR'], stages: ['licence', 'master', 'doctorat'], maxAge: { licence: 20, master: 29, doctorat: 34 }, except: ['TR'], deadline: '2027-02-20',
    provider: { fr: 'Gouvernement turc', en: 'Turkish government' }, url: 'https://www.turkiyeburslari.gov.tr',
    amount: { fr: 'entièrement financée', en: 'fully funded' },
    summary: { fr: 'Scolarité, logement, allocation, assurance, billet d’avion et une année de turc.', en: 'Tuition, housing, allowance, insurance, a flight and a year of Turkish classes.' },
    when: { fr: 'D’habitude du 10 janvier au 20 février. Les dates 2027 restent à confirmer sur le site.', en: 'Usually from 10 January to 20 February. Check the site to confirm the 2027 dates.' },
    body: { fr: 'Ouverte à toutes les nationalités. Il faut avoir moins de 21 ans en licence, moins de 30 ans en master, moins de 35 ans en doctorat, et une moyenne d’au moins 70 % en licence, 75 % ensuite, 90 % pour la santé.', en: 'Open to all nationalities. You must be under 21 for a bachelor’s, under 30 for a master’s, under 35 for a PhD, with an average of at least 70% for a bachelor’s, 75% above that, and 90% for health subjects.' },
  },
  {
    key: 'erasmus_mundus', name: 'Erasmus Mundus', hosts: [], stages: ['master'],
    provider: { fr: 'Union européenne', en: 'European Union' }, url: 'https://www.eacea.ec.europa.eu/scholarships/erasmus-mundus-catalogue_en',
    amount: { fr: '1 400 € par mois', en: '€1,400 a month' },
    summary: { fr: 'Un master dans au moins deux pays européens, sans frais de scolarité, ouvert au monde entier.', en: 'A master’s in at least two European countries, with no tuition fees, open to the whole world.' },
    when: { fr: 'La plupart des masters ferment entre octobre et janvier. Chacun a sa date.', en: 'Most programmes close between October and January. Each has its own date.' },
    body: { fr: 'Il n’y a pas de guichet unique : choisissez dans le catalogue, puis postulez auprès de chaque master. Il faut une licence, ou être en dernière année.', en: 'There is no central application: choose from the catalogue, then apply to each programme. You need a bachelor’s degree, or to be in your final year.' },
  },
  {
    key: 'eiffel', name: 'France Excellence Eiffel', hosts: ['FR'], stages: ['master', 'doctorat'], except: ['FR'], deadline: '2027-01-06',
    provider: { fr: 'Campus France', en: 'Campus France' }, url: 'https://www.campusfrance.org/fr/le-programme-de-bourses-france-excellence-eiffel',
    amount: { fr: '1 200 € par mois en master', en: '€1,200 a month for a master’s' },
    summary: { fr: 'Pour les étudiants étrangers de haut niveau qui visent un master ou un doctorat en France.', en: 'For high-achieving international students aiming for a master’s or PhD in France.' },
    when: { fr: 'Le 6 janvier 2027 est la date des établissements. La vôtre, fixée par l’université, est souvent bien plus tôt.', en: '6 January 2027 is the date for universities. Yours is set by the university and is often much earlier.' },
    body: { fr: 'Vous ne postulez pas vous-même auprès de Campus France : c’est l’établissement qui présente votre dossier. Contactez-le dès l’automne. Les frais de scolarité ne sont pas couverts.', en: 'You do not apply to Campus France yourself: the university submits your file. Contact it in the autumn. Tuition fees are not covered.' },
  },
  {
    key: 'chevening', name: 'Chevening', hosts: ['GB'], stages: ['master'], except: [...EEA, 'GB', 'US'], needsWork: true,
    provider: { fr: 'Gouvernement britannique', en: 'UK government' }, url: 'https://www.chevening.org',
    amount: { fr: 'entièrement financée', en: 'fully funded' },
    summary: { fr: 'Un an de master au Royaume-Uni, tout compris, pour ceux qui ont déjà travaillé deux ans.', en: 'A one-year master’s in the UK, all costs covered, for people with two years of work behind them.' },
    when: { fr: 'La dernière campagne a fermé le 6 octobre 2026. La suivante devrait ouvrir en août 2027.', en: 'The last round closed on 6 October 2026. The next should open in August 2027.' },
    body: { fr: 'Il faut 2 800 heures de travail après la licence, choisir trois masters, et rentrer dans son pays pendant au moins deux ans ensuite.', en: 'You need 2,800 hours of work after your bachelor’s, a choice of three courses, and to return home for at least two years afterwards.' },
  },
  {
    key: 'commonwealth', name: 'Commonwealth Scholarships', hosts: ['GB'], stages: ['master', 'doctorat'], only: COMMONWEALTH_DEVELOPING,
    provider: { fr: 'Commission des bourses du Commonwealth', en: 'Commonwealth Scholarship Commission' }, url: 'https://cscuk.fcdo.gov.uk',
    amount: { fr: 'entièrement financée', en: 'fully funded' },
    summary: { fr: 'Master ou doctorat au Royaume-Uni pour les citoyens de pays du Commonwealth qui n’ont pas les moyens d’y étudier.', en: 'A master’s or PhD in the UK for Commonwealth citizens who could not otherwise afford it.' },
    when: { fr: 'En général de septembre à octobre. Votre organisme national peut avoir sa propre date.', en: 'Usually September to October. Your national agency may have its own date.' },
    body: { fr: 'Aucune expérience professionnelle minimale. La liste des pays éligibles change : vérifiez-la. Vous devez être présenté par un organisme de votre pays.', en: 'No minimum work experience. The list of eligible countries changes, so check it. You must be nominated by an agency in your country.' },
  },
  {
    key: 'gates_cambridge', name: 'Gates Cambridge', hosts: ['GB'], stages: ['master', 'doctorat'], except: ['GB'],
    provider: { fr: 'Fondation Gates Cambridge', en: 'Gates Cambridge Trust' }, url: 'https://www.gatescambridge.org',
    amount: { fr: 'entièrement financée', en: 'fully funded' },
    summary: { fr: 'Master ou doctorat à Cambridge, pour toutes les nationalités sauf britannique.', en: 'A master’s or PhD at Cambridge, for every nationality except British.' },
    when: { fr: 'D’octobre à début janvier selon la formation.', en: 'October to early January, depending on the course.' },
    body: { fr: 'La demande se fait en même temps que votre candidature à l’université de Cambridge.', en: 'You apply as part of your application to the University of Cambridge.' },
  },
  {
    key: 'daad', name: 'DAAD', hosts: ['DE'], stages: ['master', 'doctorat'], except: ['DE'],
    provider: { fr: 'Office allemand d’échanges universitaires', en: 'German Academic Exchange Service' }, url: 'https://www2.daad.de/deutschland/stipendium/datenbank/en/21148-scholarship-database/',
    amount: { fr: 'allocation mensuelle', en: 'monthly allowance' },
    summary: { fr: 'Des dizaines de programmes pour étudier ou faire de la recherche en Allemagne.', en: 'Dozens of programmes to study or do research in Germany.' },
    when: { fr: 'Selon le programme et votre pays.', en: 'Depends on the programme and your country.' },
    body: { fr: 'Filtrez la base de données par pays d’origine et par niveau. Dans la plupart des universités publiques allemandes, la scolarité est déjà gratuite.', en: 'Filter the database by home country and level. Most public universities in Germany already charge no tuition.' },
  },
  {
    key: 'fulbright', name: 'Fulbright', hosts: ['US'], stages: ['master', 'doctorat'], except: ['US'],
    provider: { fr: 'Gouvernement américain', en: 'US government' }, url: 'https://foreign.fulbrightonline.org',
    amount: { fr: 'entièrement financée le plus souvent', en: 'usually fully funded' },
    summary: { fr: 'Études ou recherche aux États-Unis, avec un programme propre à chaque pays.', en: 'Study or research in the United States, with a programme specific to each country.' },
    when: { fr: 'Fixée par la commission Fulbright ou l’ambassade de votre pays.', en: 'Set by the Fulbright commission or embassy in your country.' },
    body: { fr: 'Choisissez votre pays sur le site : les conditions, les niveaux et les dates changent de l’un à l’autre.', en: 'Choose your country on the site: conditions, levels and dates differ from one to the next.' },
  },
  {
    key: 'mext', name: 'MEXT', hosts: ['JP'], stages: ['licence', 'master', 'doctorat'], except: ['JP'],
    provider: { fr: 'Gouvernement japonais', en: 'Japanese government' }, url: 'https://www.studyinjapan.go.jp/en/planning/scholarship/',
    amount: { fr: 'entièrement financée', en: 'fully funded' },
    summary: { fr: 'Scolarité, allocation et vol pour étudier au Japon, avec une préparation à la langue.', en: 'Tuition, allowance and flight to study in Japan, with language preparation.' },
    when: { fr: 'La voie des ambassades ouvre en général au printemps.', en: 'The embassy route usually opens in spring.' },
    body: { fr: 'Deux voies : l’ambassade du Japon dans votre pays, ou la recommandation d’une université japonaise. Une limite d’âge s’applique.', en: 'Two routes: the Japanese embassy in your country, or recommendation by a Japanese university. An age limit applies.' },
  },
  {
    key: 'gks', name: 'Global Korea Scholarship', hosts: ['KR'], stages: ['licence', 'master', 'doctorat'], except: ['KR'],
    provider: { fr: 'Gouvernement coréen', en: 'Korean government' }, url: 'https://www.studyinkorea.go.kr',
    amount: { fr: 'entièrement financée', en: 'fully funded' },
    summary: { fr: 'Scolarité, allocation, vol et une année de coréen.', en: 'Tuition, allowance, flight and a year of Korean classes.' },
    when: { fr: 'Master et doctorat en février et mars, licence en septembre et octobre, en général.', en: 'Usually February and March for master’s and PhD, September and October for a bachelor’s.' },
    body: { fr: 'Par l’ambassade de Corée ou directement par une université. Le nombre de places dépend du pays, et une limite d’âge s’applique.', en: 'Through the Korean embassy or directly through a university. Places depend on your country, and an age limit applies.' },
  },
  {
    key: 'csc', name: 'Chinese Government Scholarship', hosts: ['CN'], stages: ['licence', 'master', 'doctorat'], except: ['CN'],
    provider: { fr: 'Gouvernement chinois', en: 'Chinese government' }, url: 'https://www.campuschina.org',
    amount: { fr: 'entièrement ou en partie financée', en: 'fully or partly funded' },
    summary: { fr: 'Études en Chine à tous les niveaux, par l’ambassade ou par l’université.', en: 'Study in China at every level, through the embassy or the university.' },
    when: { fr: 'De février à mai selon la voie et le pays.', en: 'February to May, depending on the route and country.' },
    body: { fr: 'L’ambassade de Chine fixe la date et le nombre de places dans votre pays.', en: 'The Chinese embassy sets the date and number of places in your country.' },
  },
  {
    key: 'australia_awards', name: 'Australia Awards', hosts: ['AU'], stages: ['licence', 'master', 'doctorat'], except: [...EEA, 'AU', 'NZ', 'US', 'CA', 'GB', 'JP', 'KR', 'SG'],
    provider: { fr: 'Gouvernement australien', en: 'Australian government' }, url: 'https://www.dfat.gov.au/people-to-people/australia-awards',
    amount: { fr: 'entièrement financée', en: 'fully funded' },
    summary: { fr: 'Pour les citoyens de pays partenaires en développement, surtout en Asie et dans le Pacifique.', en: 'For citizens of partner developing countries, mostly in Asia and the Pacific.' },
    when: { fr: 'D’habitude de février à avril.', en: 'Usually February to April.' },
    body: { fr: 'Vérifiez que votre pays participe cette année. Il faut rentrer chez soi au moins deux ans après les études.', en: 'Check that your country takes part this year. You must return home for at least two years afterwards.' },
  },
  {
    key: 'jjwbgsp', name: 'Joint Japan/World Bank Scholarship', hosts: [], stages: ['master'], except: [...EEA, 'AU', 'NZ', 'US', 'CA', 'GB', 'JP', 'KR', 'SG'], needsWork: true, deadline: '2027-02-26',
    provider: { fr: 'Banque mondiale et Japon', en: 'World Bank and Japan' }, url: 'https://www.worldbank.org/en/programs/scholarships',
    amount: { fr: 'entièrement financée', en: 'fully funded' },
    summary: { fr: 'Un master lié au développement dans une université partenaire, pour des professionnels de pays en développement.', en: 'A development-related master’s at a partner university, for professionals from developing countries.' },
    when: { fr: 'Du 18 janvier au 26 février 2027, puis du 29 mars au 21 mai 2027.', en: '18 January to 26 February 2027, then 29 March to 21 May 2027.' },
    body: { fr: 'Il faut plusieurs années d’expérience récente et être déjà admis dans un master participant.', en: 'You need several years of recent work experience and an admission to a participating master’s.' },
  },
  {
    key: 'mandela_rhodes', name: 'Mandela Rhodes', hosts: ['ZA'], stages: ['master'], only: AFRICA, maxAge: { master: 29 }, deadline: '2027-04-14',
    provider: { fr: 'Fondation Mandela Rhodes', en: 'Mandela Rhodes Foundation' }, url: 'https://www.mandelarhodes.org',
    amount: { fr: 'entièrement financée', en: 'fully funded' },
    summary: { fr: 'Honours ou master en Afrique du Sud pour les citoyens de tout pays africain.', en: 'Honours or master’s in South Africa for citizens of any African country.' },
    when: { fr: 'Du 9 mars au 14 avril 2027.', en: '9 March to 14 April 2027.' },
    body: { fr: 'Pour les 19 à 29 ans. La sélection porte autant sur l’engagement que sur les notes.', en: 'For people aged 19 to 29. Selection looks at commitment as much as grades.' },
  },
  {
    key: 'mastercard', name: 'Mastercard Foundation Scholars', hosts: [], stages: ['licence', 'master'], only: AFRICA,
    provider: { fr: 'Fondation Mastercard', en: 'Mastercard Foundation' }, url: 'https://mastercardfdn.org/en/what-we-do/our-programs/mastercard-foundation-scholars-program/',
    amount: { fr: 'entièrement financée', en: 'fully funded' },
    summary: { fr: 'Pour de jeunes Africains prometteurs aux moyens limités, dans des universités partenaires d’Afrique et d’ailleurs.', en: 'For promising young Africans with limited means, at partner universities in Africa and beyond.' },
    when: { fr: 'Chaque université partenaire a sa date.', en: 'Each partner university has its own date.' },
    body: { fr: 'La demande se fait auprès de l’université, pas de la fondation.', en: 'You apply to the university, not to the foundation.' },
  },
];

export interface NationalAid { name: string; url: string; about: Text; amount?: Text }

/**
 * L'organisme officiel de chaque pays, quand ses règles ne sont pas encore calculées par l'app.
 * Vérifiez les liens avec `npm run check:links`.
 */
export const NATIONAL_AID: Record<Country, NationalAid> = {
  PT: { name: 'DGES', url: 'https://www.dges.gov.pt', about: { fr: 'Les bourses d’études de l’enseignement supérieur.', en: 'Grants for higher education.' } },
  NO: { name: 'Lånekassen', url: 'https://lanekassen.no', about: { fr: 'Prêts et bourses d’études.', en: 'Study loans and grants.' } },
  DK: { name: 'SU', url: 'https://www.su.dk', about: { fr: 'L’allocation mensuelle des étudiants.', en: 'The monthly grant for students.' } },
  FI: { name: 'Kela', url: 'https://www.kela.fi/students', about: { fr: 'Aide aux études, garantie de prêt et repas.', en: 'Study grant, loan guarantee and meals.' } },
  AT: { name: 'Studienbeihilfe', url: 'https://www.stipendium.at', about: { fr: 'La bourse d’études selon les besoins.', en: 'The needs-based study grant.' } },
  ZA: { name: 'NSFAS', url: 'https://www.nsfas.org.za', about: { fr: 'Financement des études publiques pour les familles modestes. Les demandes pour 2027 ont ouvert le 18 septembre et fermé fin octobre 2026.', en: 'Funding for public studies for low-income families. Applications for 2027 opened on 18 September and closed at the end of October 2026.' } },
  NG: { name: 'NELFUND', url: 'https://nelf.gov.ng', about: { fr: 'Prêts étudiants fédéraux sans intérêts.', en: 'Federal interest-free student loans.' } },
  KE: { name: 'Higher Education Financing', url: 'https://www.hef.co.ke', about: { fr: 'Une seule demande gratuite pour la bourse, le prêt et l’aide de l’État.', en: 'One free application for the state scholarship, loan and bursary.' } },
  GH: { name: 'Students Loan Trust Fund', url: 'https://www.sltf.gov.gh', about: { fr: 'Prêts étudiants publics.', en: 'Public student loans.' } },
  TZ: { name: 'HESLB', url: 'https://www.heslb.go.tz', about: { fr: 'Prêts et bourses de l’enseignement supérieur.', en: 'Loans and grants for higher education.' } },
  UG: { name: 'HESFB', url: 'https://hesfb.go.ug', about: { fr: 'Prêts et bourses de l’enseignement supérieur.', en: 'Loans and scholarships for higher education.' } },
  IN: { name: 'National Scholarship Portal', url: 'https://scholarships.gov.in', about: { fr: 'Le guichet unique des bourses du gouvernement central et des États.', en: 'The single window for central and state government scholarships.' } },
  PK: { name: 'Higher Education Commission', url: 'https://www.hec.gov.pk', about: { fr: 'Bourses selon les besoins et bourses à l’étranger.', en: 'Needs-based and overseas scholarships.' } },
  PH: { name: 'CHED', url: 'https://ched.gov.ph', about: { fr: 'Bourses publiques et gratuité dans les universités d’État.', en: 'Public scholarships and free tuition at state universities.' } },
  ID: { name: 'KIP Kuliah', url: 'https://kip-kuliah.kemdiktisaintek.go.id', about: { fr: 'Frais et allocation pour les familles modestes.', en: 'Fees and allowance for low-income families.' } },
  MY: { name: 'PTPTN', url: 'https://www.ptptn.gov.my', about: { fr: 'Le prêt national pour l’enseignement supérieur.', en: 'The national higher education loan.' } },
  BR: { name: 'ProUni e Fies', url: 'https://acessounico.mec.gov.br', about: { fr: 'Bourses dans le privé et financement étudiant.', en: 'Scholarships at private universities and student financing.' } },
  MX: { name: 'Becas para el Bienestar', url: 'https://www.gob.mx/becasbenitojuarez', about: { fr: 'Les bourses fédérales pour les études supérieures.', en: 'Federal grants for higher education.' } },
  AR: { name: 'Progresar', url: 'https://www.argentina.gob.ar/educacion/progresar', about: { fr: 'La bourse nationale pour les études supérieures.', en: 'The national grant for higher education.' } },
  CL: { name: 'Beneficios Estudiantiles', url: 'https://portal.beneficiosestudiantiles.cl', about: { fr: 'Gratuité, bourses et crédits.', en: 'Free tuition, scholarships and loans.' } },
  CO: { name: 'ICETEX', url: 'https://web.icetex.gov.co', about: { fr: 'Crédits et bourses, dont des bourses à l’étranger.', en: 'Loans and scholarships, including study abroad.' } },
  PE: { name: 'PRONABEC', url: 'https://www.gob.pe/pronabec', about: { fr: 'Beca 18 et les autres bourses de l’État.', en: 'Beca 18 and other state scholarships.' } },
};
