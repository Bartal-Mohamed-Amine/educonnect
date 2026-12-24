import { EEA, type Country } from './countries';
import type { AidResult, NationalReport, Situation } from './eligibility';
import { pick, t, type Text } from './i18n';
import type { Stage } from './world';

/** Ce qu'il faut savoir pour partir étudier dans un pays. Relu le 22 décembre 2026. */
export interface Destination {
  /** Frais pour un étudiant venu de loin, argent à prouver pour le visa, travail autorisé, séjour après le diplôme. */
  tuition: Text; funds: Text; fundsNote: Text; work: Text; after: Text; tip: Text;
  site: string; visa: string;
}
export const DESTINATIONS: Record<Country, Destination> = {
  FR: {
    funds: { fr: '615 € par mois', en: '€615 a month' }, fundsNote: { fr: 'Montant demandé pour le visa étudiant, hors Union européenne.', en: 'Amount required for the student visa, for people from outside the EU.' },
    tuition: { fr: 'À l’université publique, les étudiants hors Union européenne payaient 2 895 € par an en licence et 3 941 € en master en 2025-2026. Beaucoup d’universités accordent des exonérations.', en: 'At public universities, students from outside the EU paid €2,895 a year for a bachelor’s and €3,941 for a master’s in 2025-26. Many universities grant waivers.' },
    work: { fr: '964 heures par an, soit environ 20 heures par semaine.', en: '964 hours a year, about 20 hours a week.' }, after: { fr: 'Un an pour chercher un emploi après un master ou une licence professionnelle.', en: 'One year to look for a job after a master’s or professional bachelor’s.' },
    tip: { fr: 'Beaucoup de pays passent par la procédure Études en France. Elle ferme souvent en décembre ou en janvier.', en: 'Many countries go through the Études en France procedure. It often closes in December or January.' },
    site: 'https://www.campusfrance.org', visa: 'https://france-visas.gouv.fr',
  },
  DE: {
    funds: { fr: '992 € par mois', en: '€992 a month' }, fundsNote: { fr: 'Soit 11 904 € pour un an, le plus souvent sur un compte bloqué. Une hausse est discutée pour 2027.', en: 'That is €11,904 for a year, usually in a blocked account. An increase is being discussed for 2027.' },
    tuition: { fr: 'Gratuit dans la plupart des universités publiques, avec une contribution chaque semestre. Le Bade-Wurtemberg et quelques universités font payer les étudiants hors Union européenne.', en: 'Free at most public universities, with a contribution each semester. Baden-Württemberg and a few universities charge students from outside the EU.' },
    work: { fr: '140 jours pleins ou 280 demi-journées par an, ou 20 heures par semaine.', en: '140 full days or 280 half days a year, or 20 hours a week.' }, after: { fr: '18 mois pour chercher un emploi qualifié.', en: '18 months to look for a qualified job.' },
    tip: { fr: 'Prenez rendez-vous pour le visa dès l’admission : l’attente dure parfois des mois.', en: 'Book the visa appointment as soon as you are admitted: the wait can last months.' },
    site: 'https://www.study-in-germany.de/en/', visa: 'https://www.make-it-in-germany.com/en/visa/kinds-of-visa/studying',
  },
  CH: {
    funds: { fr: '21 000 CHF par an', en: 'CHF 21,000 a year' }, fundsNote: { fr: 'Montant demandé par le canton de Zurich. Chaque canton fixe le sien.', en: 'Amount required by the canton of Zurich. Each canton sets its own.' },
    tuition: { fr: 'De 435 à 4 000 CHF par semestre selon l’université. L’ETH Zurich et l’EPFL demandent 2 190 CHF aux étudiants venus de l’étranger.', en: 'CHF 435 to CHF 4,000 a semester depending on the university. ETH Zurich and EPFL charge CHF 2,190 to students who come from abroad.' },
    work: { fr: '15 heures par semaine, et seulement après six mois de cours hors Union européenne.', en: '15 hours a week, and only after six months of study for people from outside the EU.' }, after: { fr: 'Six mois pour chercher un emploi.', en: 'Six months to look for a job.' },
    tip: { fr: 'La vie coûte cher : l’ETH conseille de prévoir de 20 000 à 26 000 CHF par an.', en: 'Living costs are high: ETH advises budgeting CHF 20,000 to 26,000 a year.' },
    site: 'https://www.swissuniversities.ch/en', visa: 'https://www.sem.admin.ch/sem/en/home.html',
  },
  ES: {
    funds: { fr: '600 € par mois', en: '€600 a month' }, fundsNote: { fr: 'Soit 100 % de l’IPREM. L’argent réservé aux frais de scolarité ne compte pas.', en: 'That is 100% of the IPREM index. Money set aside for tuition does not count.' },
    tuition: { fr: 'Environ 700 à 3 500 € par an dans le public. Certaines régions font payer plus cher hors Union européenne.', en: 'About €700 to €3,500 a year at public universities. Some regions charge more to people from outside the EU.' },
    work: { fr: '30 heures par semaine dans le supérieur, sans autre permis.', en: '30 hours a week in higher education, with no extra permit.' }, after: { fr: 'Jusqu’à 24 mois pour chercher un emploi.', en: 'Up to 24 months to look for a job.' },
    tip: { fr: 'Déposez la demande de visa au moins deux mois avant la rentrée.', en: 'Apply for the visa at least two months before classes start.' },
    site: 'https://www.studyinspain.info/en/', visa: 'https://www.exteriores.gob.es/en/ServiciosAlCiudadano/Paginas/Servicios-consulares.aspx',
  },
  IT: {
    funds: { fr: 'environ 534 € par mois', en: 'about €534 a month' }, fundsNote: { fr: 'Référence de 2025-2026, relevée chaque année. Vérifiez auprès du consulat.', en: 'The 2025-26 reference, raised every year. Check with the consulate.' },
    tuition: { fr: 'Dans le public, les frais dépendent des revenus de la famille, y compris pour les étudiants étrangers, et peuvent être nuls.', en: 'At public universities, fees depend on family income, including for international students, and can be zero.' },
    work: { fr: '20 heures par semaine.', en: '20 hours a week.' }, after: { fr: 'Jusqu’à 12 mois pour chercher un emploi.', en: 'Up to 12 months to look for a job.' },
    tip: { fr: 'La bourse régionale est ouverte aux étudiants étrangers. Faites traduire et légaliser tôt les papiers de revenus de votre famille.', en: 'The regional grant is open to international students. Get your family’s income documents translated and legalised early.' },
    site: 'https://www.universitaly.it', visa: 'https://vistoperitalia.esteri.it',
  },
  NL: {
    funds: { fr: '1 130,77 € par mois', en: '€1,130.77 a month' }, fundsNote: { fr: 'Pour une demande faite en 2026. Le montant change chaque 1er janvier. L’université dépose la demande pour vous.', en: 'For an application made in 2026. The amount changes every 1 January. The university applies for you.' },
    tuition: { fr: 'Hors Union européenne, environ 9 000 à 22 000 € par an, et davantage en médecine.', en: 'From outside the EU, about €9,000 to €22,000 a year, and more for medicine.' },
    work: { fr: '16 heures par semaine, ou à plein temps de juin à août. L’employeur doit obtenir un permis.', en: '16 hours a week, or full time from June to August. The employer needs a permit.' }, after: { fr: 'Un an pour chercher un emploi.', en: 'One year to look for a job.' },
    tip: { fr: 'Cherchez un logement dès l’admission : c’est souvent plus difficile que le visa.', en: 'Look for housing as soon as you are admitted: it is often harder than the visa.' },
    site: 'https://www.studyinnl.org', visa: 'https://ind.nl/en/residence-permits/study',
  },
  BE: {
    funds: { fr: '1 062 € par mois', en: '€1,062 a month' }, fundsNote: { fr: 'Montant net pour 2026-2027, hors frais d’inscription. Relevé chaque année.', en: 'Net amount for 2026-27, on top of tuition. Raised every year.' },
    tuition: { fr: 'En Wallonie et à Bruxelles, 1 194 € par an, plus 4 175 € pour beaucoup d’étudiants hors Union européenne. En Flandre, chaque université fixe ses frais.', en: 'In French-speaking Belgium, €1,194 a year, plus €4,175 for many students from outside the EU. In Flanders, each university sets its fees.' },
    work: { fr: '20 heures par semaine pendant les cours, sans limite pendant les vacances scolaires.', en: '20 hours a week during term, with no limit in school holidays.' }, after: { fr: 'Un an au plus pour chercher un emploi.', en: 'Up to one year to look for a job.' },
    tip: { fr: 'Côté francophone, demandez l’équivalence de votre bac très tôt : sans elle, pas d’inscription en bachelier.', en: 'On the French-speaking side, request recognition of your school-leaving certificate early: you cannot enrol in a bachelor’s without it.' },
    site: 'https://www.studyinbelgium.be', visa: 'https://dofi.ibz.be/en',
  },
  GB: {
    funds: { fr: '1 203 £ par mois, 1 570 £ à Londres', en: '£1,203 a month, £1,570 in London' }, fundsNote: { fr: 'Pour neuf mois au plus, soit 10 827 £ ou 14 130 £, en plus des frais. L’argent doit être sur le compte 28 jours de suite.', en: 'For up to nine months, so £10,827 or £14,130, on top of fees. The money must be held for 28 days in a row.' },
    tuition: { fr: 'Fixés par chaque université, et bien plus élevés pour les étudiants étrangers. Ajoutez 776 £ par an pour la santé.', en: 'Set by each university, and much higher for international students. Add £776 a year for healthcare.' },
    work: { fr: '20 heures par semaine pendant les cours, à plein temps ensuite.', en: '20 hours a week during term, full time outside it.' }, after: { fr: '18 mois avec le visa Graduate pour les demandes faites à partir de 2027, trois ans après un doctorat.', en: '18 months on the Graduate visa for applications made from 2027, three years after a PhD.' },
    tip: { fr: 'Les bourses de l’université elle-même sont les plus accessibles. Cherchez « international scholarships » sur son site.', en: 'The university’s own scholarships are the most accessible. Search “international scholarships” on its site.' },
    site: 'https://study-uk.britishcouncil.org', visa: 'https://www.gov.uk/student-visa',
  },
  IE: {
    funds: { fr: '10 000 € par an', en: '€10,000 a year' }, fundsNote: { fr: 'En plus des frais de scolarité.', en: 'On top of tuition fees.' },
    tuition: { fr: 'Fixés par chaque université pour les étudiants hors Union européenne. L’UCD estime la vie à Dublin à environ 2 445 € par mois.', en: 'Set by each university for students from outside the EU. UCD puts living costs in Dublin at about €2,445 a month.' },
    work: { fr: '20 heures par semaine pendant les cours, 40 pendant les périodes de vacances fixées par l’État.', en: '20 hours a week during term, 40 in the holiday periods set by the state.' }, after: { fr: 'Un an après une licence, deux ans après un master.', en: 'One year after a bachelor’s, two years after a master’s.' },
    tip: { fr: 'Cherchez les bourses Government of Ireland, ouvertes aux étudiants hors Europe.', en: 'Look for the Government of Ireland scholarships, open to students from outside Europe.' },
    site: 'https://www.educationinireland.com', visa: 'https://www.irishimmigration.ie',
  },
  SE: {
    funds: { fr: '10 656 SEK par mois', en: 'SEK 10,656 a month' }, fundsNote: { fr: 'Pour une demande faite en 2026, sur toute la durée du permis.', en: 'For an application made in 2026, for the whole length of the permit.' },
    tuition: { fr: 'Gratuit pour les Européens. Hors Union européenne, chaque université fixe ses frais.', en: 'Free for Europeans. From outside the EU, each university sets its fees.' },
    work: { fr: '15 heures par semaine pendant les cours pour les permis accordés depuis le 11 juin 2026.', en: '15 hours a week during term, for permits granted since 11 June 2026.' }, after: { fr: 'Un permis pour chercher un emploi existe. Demandez-le avant la fin de vos études.', en: 'A permit to look for work exists. Apply before your studies end.' },
    tip: { fr: 'Il faut valider 37,5 crédits la première année, puis 45 par an, pour garder le permis.', en: 'You must earn 37.5 credits in the first year, then 45 a year, to keep the permit.' },
    site: 'https://studyinsweden.se', visa: 'https://www.migrationsverket.se/en/you-want-to-apply/study/higher-education.html',
  },
  US: {
    funds: { fr: 'une année complète de frais', en: 'one full year of costs' }, fundsNote: { fr: 'Pas de montant national : chaque université l’écrit sur le formulaire I-20.', en: 'There is no national figure: each university writes it on the I-20 form.' },
    tuition: { fr: 'Fixés par chaque université, avec de très grands écarts. Les community colleges coûtent bien moins cher les deux premières années.', en: 'Set by each university, with very wide gaps. Community colleges cost much less for the first two years.' },
    work: { fr: '20 heures par semaine sur le campus pendant les cours.', en: '20 hours a week on campus during term.' }, after: { fr: '12 mois avec l’OPT, 24 de plus dans les filières scientifiques.', en: '12 months on OPT, plus 24 for science and technology degrees.' },
    tip: { fr: 'Certaines universités couvrent tous les besoins des étudiants étrangers. Cherchez « meets full need for international students ».', en: 'Some colleges cover the full need of international students. Search “meets full need for international students”.' },
    site: 'https://educationusa.state.gov', visa: 'https://studyinthestates.dhs.gov',
  },
  CA: {
    funds: { fr: '23 448 $ CA par an', en: 'CA$23,448 a year' }, fundsNote: { fr: 'Hors Québec, en plus des frais et du voyage. Au Québec : 24 617 $ pour 2026.', en: 'Outside Quebec, on top of tuition and travel. In Quebec: CA$24,617 for 2026.' },
    tuition: { fr: 'Fixés par chaque université, plus élevés pour les étudiants étrangers. Au Québec, les Français et les Belges francophones ont un tarif réduit.', en: 'Set by each university, higher for international students. In Quebec, French and French-speaking Belgian students get a reduced rate.' },
    work: { fr: '24 heures par semaine hors campus pendant les cours.', en: '24 hours a week off campus during term.' }, after: { fr: 'Jusqu’à trois ans avec le permis post-diplôme, selon la formation et l’établissement.', en: 'Up to three years on the post-graduation permit, depending on the course and school.' },
    tip: { fr: 'Le nombre de permis d’études est limité. Vérifiez que votre formation ouvre droit au permis post-diplôme avant de payer.', en: 'Study permits are capped. Check that your course leads to the post-graduation permit before you pay.' },
    site: 'https://www.educanada.ca', visa: 'https://www.canada.ca/en/immigration-refugees-citizenship/services/study-canada/study-permit.html',
  },
  AU: {
    funds: { fr: '29 710 $ AU par an', en: 'A$29,710 a year' }, fundsNote: { fr: 'En plus des frais et du voyage. Le visa coûte 2 500 $ AU depuis juillet 2026.', en: 'On top of tuition and travel. The visa has cost A$2,500 since July 2026.' },
    tuition: { fr: 'Fixés par chaque université, élevés pour les étudiants étrangers.', en: 'Set by each university, high for international students.' },
    work: { fr: '48 heures par quinzaine pendant les cours, sans limite pendant les pauses.', en: '48 hours a fortnight during term, with no limit in breaks.' }, after: { fr: 'En général deux ans après une licence ou un master, trois après une recherche.', en: 'Usually two years after a bachelor’s or taught master’s, three after research.' },
    tip: { fr: 'Beaucoup d’universités accordent automatiquement une réduction aux étudiants étrangers bien notés.', en: 'Many universities automatically give a discount to international students with good grades.' },
    site: 'https://www.studyaustralia.gov.au', visa: 'https://immi.homeaffairs.gov.au/visas/getting-a-visa/visa-listing/student-500',
  },
  NZ: {
    funds: { fr: '20 000 $ NZ par an', en: 'NZ$20,000 a year' }, fundsNote: { fr: 'En plus des frais de scolarité.', en: 'On top of tuition fees.' },
    tuition: { fr: 'Fixés par chaque université. En doctorat, les étudiants étrangers paient en général le tarif local.', en: 'Set by each university. For a PhD, international students usually pay the local rate.' },
    work: { fr: '25 heures par semaine pendant les cours, sans limite en master de recherche et en doctorat.', en: '25 hours a week during term, with no limit for a research master’s or PhD.' }, after: { fr: 'Jusqu’à trois ans selon le diplôme.', en: 'Up to three years, depending on the qualification.' },
    tip: { fr: 'Le doctorat au tarif local, avec droit de travailler, en fait une destination à part.', en: 'A PhD at the local rate, with the right to work, makes it stand out.' },
    site: 'https://www.studywithnewzealand.govt.nz', visa: 'https://www.immigration.govt.nz/visas/fee-paying-student-visa/',
  },
  JP: {
    funds: { fr: 'fixé au cas par cas', en: 'decided case by case' }, fundsNote: { fr: 'L’école demande votre certificat d’éligibilité et vous indique les preuves à fournir.', en: 'The school requests your certificate of eligibility and tells you what proof is needed.' },
    tuition: { fr: 'Dans les universités nationales, le tarif de référence est de 535 800 yens par an. Quelques-unes l’ont augmenté.', en: 'At national universities, the standard fee is ¥535,800 a year. A few have raised it.' },
    work: { fr: '28 heures par semaine avec une autorisation, 8 heures par jour pendant les longues vacances.', en: '28 hours a week with permission, 8 hours a day during long holidays.' }, after: { fr: 'Jusqu’à un an pour chercher un emploi.', en: 'Up to one year to look for a job.' },
    tip: { fr: 'Demandez une réduction de frais à l’université dès l’inscription : elle est souvent ouverte aux étrangers.', en: 'Ask the university for a fee reduction when you enrol: it is often open to international students.' },
    site: 'https://www.studyinjapan.go.jp/en/', visa: 'https://www.mofa.go.jp/j_info/visit/visa/index.html',
  },
  KR: {
    funds: { fr: 'environ 20 millions de wons', en: 'about 20 million won' }, fundsNote: { fr: 'Autour de 16 millions hors de la région de Séoul. L’université vous dit le montant exact.', en: 'Around 16 million outside the Seoul area. The university tells you the exact amount.' },
    tuition: { fr: 'Fixés par chaque université, moins élevés dans le public.', en: 'Set by each university, lower at public ones.' },
    work: { fr: 'De 10 à 30 heures par semaine selon le diplôme et le niveau de coréen, avec une autorisation.', en: '10 to 30 hours a week depending on your degree and level of Korean, with permission.' }, after: { fr: 'Jusqu’à trois ans pour chercher un emploi.', en: 'Up to three years to look for a job.' },
    tip: { fr: 'Un bon score au TOPIK ouvre des réductions de frais et plus d’heures de travail.', en: 'A good TOPIK score opens fee discounts and more working hours.' },
    site: 'https://www.studyinkorea.go.kr', visa: 'https://www.visa.go.kr',
  },
  TR: {
    funds: { fr: 'fixé par le consulat', en: 'set by the consulate' }, fundsNote: { fr: 'Nous n’avons pas trouvé de montant officiel unique. Demandez-le au consulat.', en: 'We found no single official figure. Ask the consulate.' },
    tuition: { fr: 'Dans le public, environ 250 à 700 € par an en licence et 500 à 1 200 € en master. Bien plus en médecine et dans le privé.', en: 'At public universities, about €250 to €700 a year for a bachelor’s and €500 to €1,200 for a master’s. Much more for medicine and at private ones.' },
    work: { fr: 'Avec un permis de travail. En licence, seulement après la première année et à temps partiel.', en: 'With a work permit. For a bachelor’s, only after the first year and part time.' }, after: { fr: 'Un permis de séjour d’un an au plus, à demander dans les six mois.', en: 'A residence permit of up to one year, to request within six months.' },
    tip: { fr: 'Chaque université publique a son propre appel pour les étudiants étrangers, souvent en juin.', en: 'Each public university runs its own call for international students, often in June.' },
    site: 'https://www.studyinturkiye.gov.tr', visa: 'https://www.goc.gov.tr',
  },
  MA: {
    funds: { fr: 'fixé par le consulat', en: 'set by the consulate' }, fundsNote: { fr: 'Selon votre nationalité, le visa n’est pas toujours demandé.', en: 'Depending on your nationality, a visa is not always required.' },
    tuition: { fr: 'L’université publique est presque gratuite. Le privé fixe ses frais.', en: 'Public universities are almost free. Private ones set their fees.' },
    work: { fr: 'Le statut d’étudiant ne suffit pas pour travailler. Renseignez-vous avant d’accepter un emploi.', en: 'Student status alone does not allow you to work. Check before you accept a job.' }, after: { fr: 'Il faut changer de titre de séjour pour rester travailler.', en: 'You need to change residence status to stay and work.' },
    tip: { fr: 'L’AMCI attribue les places publiques et les bourses aux étudiants étrangers, par votre ambassade.', en: 'AMCI allocates public places and scholarships to international students, through your embassy.' },
    site: 'https://www.amci.ma', visa: 'https://www.consulat.ma',
  },
};
/** Date de relecture des guides. */
export const CHECKED = '2026-12-22';
export const DESTINATION_CODES = Object.keys(DESTINATIONS);
export const hasGuide = (code: string): boolean => Object.hasOwn(DESTINATIONS, code);

/** Une aide publique et ceux à qui elle est ouverte, en plus des citoyens. */
export interface StateAid {
  key: string; name: string; provider: Text; url: string; amount?: Text; about: Text; next: Text;
  /** Européens : tous, ou seulement ceux qui travaillent sur place. */
  eea?: 'tous' | 'travail'; settled?: boolean; everyone?: boolean;
  stages?: Stage[]; minAge?: number; maxAge?: number; publicOnly?: boolean;
}
const LOANS: Text = { fr: 'prêt', en: 'loan' };
export const STATE_AID: Record<Country, { currency: string; aids: StateAid[] }> = {
  DE: { currency: 'EUR', aids: [
    { key: 'de_bafog', name: 'BAföG', provider: { fr: 'État allemand', en: 'German government' }, url: 'https://www.bafög.de', amount: { fr: 'jusqu’à 992 € par mois', en: 'up to €992 a month' }, eea: 'travail', settled: true, maxAge: 44,
      about: { fr: 'Moitié bourse, moitié prêt sans intérêts. Tout dépend du revenu de vos parents et de votre logement.', en: 'Half grant, half interest-free loan. It all depends on your parents’ income and your housing.' }, next: { fr: 'Faites la demande dès maintenant sur bafoeg-digital.de : rien n’est versé pour les mois passés.', en: 'Apply now at bafoeg-digital.de: nothing is paid for past months.' } },
    { key: 'de_stipendium', name: 'Deutschlandstipendium', provider: { fr: 'Votre université', en: 'Your university' }, url: 'https://www.deutschlandstipendium.de', amount: { fr: '300 € par mois', en: '€300 a month' }, everyone: true, stages: ['licence', 'master'],
      about: { fr: 'Ouverte à toutes les nationalités, sans condition de revenu. Les notes et l’engagement comptent.', en: 'Open to every nationality, with no income test. Grades and commitment count.' }, next: { fr: 'Chaque université a son calendrier, souvent en été. Cherchez son nom et « Deutschlandstipendium ».', en: 'Each university has its own dates, often in summer. Search its name and “Deutschlandstipendium”.' } },
  ] },
  CH: { currency: 'CHF', aids: [
    { key: 'ch_canton', name: 'Bourse cantonale', provider: { fr: 'Votre canton', en: 'Your canton' }, url: 'https://www.edk.ch/en/education-system-ch/scholarships', eea: 'travail', settled: true,
      about: { fr: 'Chaque canton a ses barèmes, selon le revenu de la famille. C’est le canton où habitent vos parents qui décide.', en: 'Each canton has its own scale, based on family income. The canton where your parents live decides.' }, next: { fr: 'Trouvez le service des bourses de ce canton et vérifiez sa date limite.', en: 'Find that canton’s grants office and check its deadline.' } },
  ] },
  ES: { currency: 'EUR', aids: [
    { key: 'es_beca', name: 'Beca general (MEC)', provider: { fr: 'Ministère de l’Éducation', en: 'Ministry of Education' }, url: 'https://www.becaseducacion.gob.es', amount: { fr: 'frais payés, plus une somme selon vos revenus', en: 'fees paid, plus an amount based on income' }, eea: 'travail', settled: true, stages: ['licence', 'master'],
      about: { fr: 'Selon le revenu et le patrimoine de la famille, et vos résultats. Un simple permis d’études ne suffit pas.', en: 'Based on family income and assets, and your results. A study permit alone is not enough.' }, next: { fr: 'En 2026, la demande était ouverte du 7 avril au 18 mai. Attendez-vous à la même période en 2027.', en: 'In 2026, applications ran from 7 April to 18 May. Expect the same period in 2027.' } },
  ] },
  IT: { currency: 'EUR', aids: [
    { key: 'it_dsu', name: 'Borsa di studio regionale (DSU)', provider: { fr: 'Votre région', en: 'Your region' }, url: 'https://www.universitaly.it', amount: { fr: 'au moins 7 171 € par an loin de chez soi, 2 890 € sur place', en: 'at least €7,171 a year away from home, €2,890 at home' }, everyone: true, stages: ['licence', 'master'],
      about: { fr: 'Ouverte à toutes les nationalités. Il faut un ISEE sous 28 339,88 € et des résultats suffisants. Certaines régions sont plus strictes.', en: 'Open to every nationality. You need an ISEE below €28,339.88 and good enough results. Some regions are stricter.' }, next: { fr: 'Les appels sortent en général en juillet et ferment entre août et septembre. Faites calculer l’ISEE universitaire dans un CAF.', en: 'Calls usually open in July and close in August or September. Have a CAF office work out your university ISEE.' } },
  ] },
  NL: { currency: 'EUR', aids: [
    { key: 'nl_basis', name: 'Basisbeurs', provider: { fr: 'DUO', en: 'DUO' }, url: 'https://duo.nl/particulier/student-finance/', eea: 'travail', settled: true, stages: ['licence', 'master'], maxAge: 29,
      about: { fr: 'Versée sans condition de revenu. Elle devient un don si vous obtenez le diplôme dans les dix ans, avec les transports en plus.', en: 'Paid with no income test. It becomes a gift if you graduate within ten years, and travel comes with it.' }, next: { fr: 'Demandez-la sur Mijn DUO avant le début des cours. Les montants changent en janvier.', en: 'Apply on Mijn DUO before classes start. Amounts change in January.' } },
    { key: 'nl_aanvullend', name: 'Aanvullende beurs', provider: { fr: 'DUO', en: 'DUO' }, url: 'https://duo.nl/particulier/supplementary-grant/', amount: { fr: 'jusqu’à 491 € par mois', en: 'up to €491 a month' }, eea: 'travail', settled: true, stages: ['licence', 'master'], maxAge: 29,
      about: { fr: 'En plus de la bourse de base, selon le revenu de vos parents deux ans plus tôt.', en: 'On top of the basic grant, based on your parents’ income two years earlier.' }, next: { fr: 'Cochez-la dans la même demande. Cela ne coûte rien d’essayer.', en: 'Tick it in the same application. It costs nothing to try.' } },
  ] },
  BE: { currency: 'EUR', aids: [
    { key: 'be_fwb', name: 'Allocation d’études', provider: { fr: 'Fédération Wallonie-Bruxelles ou Flandre', en: 'French or Flemish Community' }, url: 'https://allocations-etudes.cfwb.be', amount: { fr: 'une allocation, et 0 € de frais côté francophone', en: 'a grant, and €0 fees on the French-speaking side' }, eea: 'travail', settled: true, stages: ['licence', 'master'],
      about: { fr: 'Selon le revenu et la taille du ménage. Même sans allocation, un revenu modeste peut réduire les frais à 374 €.', en: 'Based on household income and size. Even without the grant, a modest income can cut fees to €374.' }, next: { fr: 'La demande se fait en général de l’été à l’automne. En Flandre, passez par studietoelagen.be.', en: 'Applications usually run from summer to autumn. In Flanders, go to studietoelagen.be.' } },
  ] },
  GB: { currency: 'GBP', aids: [
    { key: 'gb_loan', name: 'Student Finance', provider: { fr: 'Gouvernement britannique', en: 'UK government' }, url: 'https://www.gov.uk/student-finance', amount: { fr: 'prêt de vie jusqu’à 14 135 £ par an en Angleterre', en: 'maintenance loan up to £14,135 a year in England' }, settled: true, stages: ['licence'], maxAge: 59,
      about: { fr: 'Un prêt pour les frais et un autre pour vivre, remboursés selon votre futur salaire. L’Écosse, le pays de Galles et l’Irlande du Nord ont leurs règles.', en: 'One loan for fees and one for living costs, repaid from your future salary. Scotland, Wales and Northern Ireland have their own rules.' }, next: { fr: 'Demandez dès le printemps, avant même d’avoir une place confirmée.', en: 'Apply in spring, even before your place is confirmed.' } },
    { key: 'gb_master', name: 'Postgraduate Master’s Loan', provider: { fr: 'Gouvernement britannique', en: 'UK government' }, url: 'https://www.gov.uk/masters-loan', amount: LOANS, settled: true, stages: ['master'], maxAge: 59,
      about: { fr: 'Une somme fixe pour le master, sans condition de revenu, à rembourser.', en: 'A fixed sum for a master’s, with no income test, to be repaid.' }, next: { fr: 'La demande se fait en ligne et une seule fois pour tout le master.', en: 'You apply online, once for the whole master’s.' } },
  ] },
  IE: { currency: 'EUR', aids: [
    { key: 'ie_susi', name: 'SUSI', provider: { fr: 'État irlandais', en: 'Irish government' }, url: 'https://www.susi.ie', amount: { fr: 'jusqu’à 7 936 € par an, plus une aide aux frais', en: 'up to €7,936 a year, plus help with fees' }, eea: 'tous', settled: true, stages: ['licence', 'master'],
      about: { fr: 'Il faut avoir vécu trois des cinq dernières années en Irlande, dans l’Espace économique européen, au Royaume-Uni ou en Suisse. Le montant dépend du revenu et de la distance.', en: 'You must have lived in Ireland, the EEA, the UK or Switzerland for three of the last five years. The amount depends on income and distance.' }, next: { fr: 'La demande pour 2026-2027 a ouvert le 1er avril 2026. Attendez-vous au printemps pour 2027-2028.', en: 'Applications for 2026-27 opened on 1 April 2026. Expect spring for 2027-28.' } },
  ] },
  SE: { currency: 'SEK', aids: [
    { key: 'se_csn', name: 'CSN', provider: { fr: 'État suédois', en: 'Swedish government' }, url: 'https://www.csn.se', amount: { fr: 'une part de bourse et une part de prêt', en: 'part grant, part loan' }, eea: 'travail', settled: true, stages: ['licence', 'master'], maxAge: 59,
      about: { fr: 'Versée chaque semaine d’études, sans regarder le revenu de vos parents.', en: 'Paid for each week of study, without looking at your parents’ income.' }, next: { fr: 'Demandez-la sur csn.se une fois admis. Vous pouvez prendre la bourse sans le prêt.', en: 'Apply at csn.se once admitted. You can take the grant without the loan.' } },
  ] },
  US: { currency: 'USD', aids: [
    { key: 'us_pell', name: 'Pell Grant (FAFSA)', provider: { fr: 'Gouvernement américain', en: 'US government' }, url: 'https://studentaid.gov', amount: { fr: 'jusqu’à 7 395 $ par an', en: 'up to $7,395 a year' }, settled: true, stages: ['licence'],
      about: { fr: 'Un don, selon l’indice calculé par la FAFSA. Au-dessus de 14 790, la bourse n’est plus versée. Réservée aux citoyens, aux titulaires de la carte verte et à quelques statuts protégés.', en: 'A gift, based on the index worked out by the FAFSA. Above 14,790 it is no longer paid. Only for citizens, green card holders and a few protected statuses.' }, next: { fr: 'Remplissez la FAFSA le plus tôt possible : certaines aides s’épuisent.', en: 'Fill in the FAFSA as early as you can: some funds run out.' } },
    { key: 'us_loans', name: 'Federal Direct Loans', provider: { fr: 'Gouvernement américain', en: 'US government' }, url: 'https://studentaid.gov/understand-aid/types/loans', amount: LOANS, settled: true,
      about: { fr: 'Prêts fédéraux, plus protecteurs que ceux des banques. À ne prendre qu’après les bourses.', en: 'Federal loans, with more protection than bank loans. Take them only after grants.' }, next: { fr: 'La même FAFSA suffit.', en: 'The same FAFSA is enough.' } },
    { key: 'us_college', name: 'Aide de l’université', provider: { fr: 'Votre université', en: 'Your university' }, url: 'https://educationusa.state.gov', everyone: true,
      about: { fr: 'La principale source pour les étudiants étrangers, qui n’ont pas droit à la FAFSA. Certaines universités couvrent tout.', en: 'The main source for international students, who cannot use the FAFSA. Some colleges cover everything.' }, next: { fr: 'Demandez l’aide en même temps que l’admission. Beaucoup utilisent le CSS Profile.', en: 'Ask for aid when you apply for admission. Many use the CSS Profile.' } },
  ] },
  CA: { currency: 'CAD', aids: [
    { key: 'ca_grant', name: 'Canada Student Grant', provider: { fr: 'Gouvernement du Canada', en: 'Government of Canada' }, url: 'https://www.canada.ca/en/services/benefits/education/student-aid/grants-loans/full-time.html', amount: { fr: 'jusqu’à 4 200 $ CA par an', en: 'up to CA$4,200 a year' }, settled: true, stages: ['licence'], publicOnly: true,
      about: { fr: 'Un don, selon le revenu et la taille de la famille. Le Québec, les Territoires du Nord-Ouest et le Nunavut ont leur propre programme.', en: 'A gift, based on family income and size. Quebec, the Northwest Territories and Nunavut have their own programme.' }, next: { fr: 'Faites la demande auprès de votre province : elle calcule la bourse et le prêt ensemble.', en: 'Apply through your province: it works out the grant and loan together.' } },
    { key: 'ca_loan', name: 'Canada Student Loan', provider: { fr: 'Gouvernement du Canada', en: 'Government of Canada' }, url: 'https://www.canada.ca/en/services/benefits/education/student-aid.html', amount: { fr: 'jusqu’à 300 $ CA par semaine, sans intérêts', en: 'up to CA$300 a week, interest-free' }, settled: true,
      about: { fr: 'Un prêt fédéral sans intérêts, à rembourser après les études.', en: 'An interest-free federal loan, repaid after your studies.' }, next: { fr: 'La demande est la même que pour la bourse.', en: 'It is the same application as for the grant.' } },
  ] },
  AU: { currency: 'AUD', aids: [
    { key: 'au_youth', name: 'Youth Allowance', provider: { fr: 'Services Australia', en: 'Services Australia' }, url: 'https://www.servicesaustralia.gov.au/youth-allowance', settled: true, minAge: 18, maxAge: 24, stages: ['licence', 'master'],
      about: { fr: 'Versée toutes les deux semaines, selon vos revenus et souvent ceux de vos parents. Un délai s’applique aux nouveaux résidents.', en: 'Paid every two weeks, based on your income and often your parents’. A waiting period applies to new residents.' }, next: { fr: 'Faites la demande dans myGov, jusqu’à 13 semaines avant le début des cours.', en: 'Claim through myGov, up to 13 weeks before your course starts.' } },
    { key: 'au_austudy', name: 'Austudy', provider: { fr: 'Services Australia', en: 'Services Australia' }, url: 'https://www.servicesaustralia.gov.au/austudy', settled: true, minAge: 25, stages: ['licence', 'master'],
      about: { fr: 'L’équivalent de Youth Allowance à partir de 25 ans, sans regarder le revenu de vos parents.', en: 'The equivalent of Youth Allowance from age 25, without looking at your parents’ income.' }, next: { fr: 'Faites la demande dans myGov, jusqu’à 13 semaines avant le début des cours.', en: 'Claim through myGov, up to 13 weeks before your course starts.' } },
    { key: 'au_hecs', name: 'HECS-HELP', provider: { fr: 'Gouvernement australien', en: 'Australian government' }, url: 'https://www.studyassist.gov.au', amount: LOANS, stages: ['licence'],
      about: { fr: 'L’État avance vos frais, remboursés par l’impôt quand votre salaire dépasse un seuil.', en: 'The government pays your fees upfront, repaid through tax once your salary passes a threshold.' }, next: { fr: 'Remplissez le formulaire de l’université avant la date de recensement.', en: 'Fill in the university’s form before the census date.' } },
  ] },
  NZ: { currency: 'NZD', aids: [
    { key: 'nz_allowance', name: 'Student Allowance', provider: { fr: 'StudyLink', en: 'StudyLink' }, url: 'https://www.studylink.govt.nz', settled: true, stages: ['licence'],
      about: { fr: 'Un versement chaque semaine, à ne pas rembourser. Avant 24 ans, le revenu de vos parents compte. Les résidents doivent vivre là depuis trois ans.', en: 'A weekly payment you do not repay. Under 24, your parents’ income counts. Residents must have lived there for three years.' }, next: { fr: 'Demandez avant le 16 décembre pour être payé à la rentrée.', en: 'Apply before 16 December to be paid when classes start.' } },
    { key: 'nz_loan', name: 'Student Loan', provider: { fr: 'StudyLink', en: 'StudyLink' }, url: 'https://www.studylink.govt.nz', amount: LOANS, settled: true,
      about: { fr: 'Pour les frais, le matériel et la vie courante. Sans intérêts tant que vous vivez en Nouvelle-Zélande.', en: 'For fees, course costs and living costs. Interest-free while you live in New Zealand.' }, next: { fr: 'N’empruntez que le nécessaire, et vérifiez vos droits à Fees Free.', en: 'Borrow only what you need, and check whether you qualify for Fees Free.' } },
  ] },
  JP: { currency: 'JPY', aids: [
    { key: 'jp_honors', name: 'JASSO Honors Scholarship', provider: { fr: 'JASSO', en: 'JASSO' }, url: 'https://www.jasso.go.jp/en/ryugaku/scholarship_j/', amount: { fr: 'allocation mensuelle', en: 'monthly allowance' }, everyone: true, stages: ['licence', 'master', 'doctorat'],
      about: { fr: 'Pour les étudiants étrangers qui paient eux-mêmes leurs études, avec de bonnes notes.', en: 'For international students who pay for their own studies and have good grades.' }, next: { fr: 'C’est l’université qui vous propose. Demandez au bureau international dès la rentrée.', en: 'The university nominates you. Ask the international office when classes start.' } },
    { key: 'jp_grant', name: 'JASSO', provider: { fr: 'JASSO', en: 'JASSO' }, url: 'https://www.jasso.go.jp/en/', amount: { fr: 'bourse ou prêt', en: 'grant or loan' }, settled: true,
      about: { fr: 'Bourse avec réduction de frais pour les revenus modestes, et prêts pour les autres.', en: 'A grant with reduced fees for low incomes, and loans for others.' }, next: { fr: 'La demande passe par votre école, au printemps ou à l’automne.', en: 'You apply through your school, in spring or autumn.' } },
  ] },
  KR: { currency: 'KRW', aids: [
    { key: 'kr_national', name: 'National Scholarship', provider: { fr: 'KOSAF', en: 'KOSAF' }, url: 'https://www.kosaf.go.kr', amount: { fr: 'selon la tranche de revenu', en: 'depends on income bracket' }, stages: ['licence'],
      about: { fr: 'La bourse nationale, réservée aux Coréens. Le montant dépend de la tranche de revenu et des notes.', en: 'The national scholarship, for Koreans only. The amount depends on income bracket and grades.' }, next: { fr: 'Deux appels par an, avant chaque semestre.', en: 'Two calls a year, before each semester.' } },
  ] },
  TR: { currency: 'TRY', aids: [
    { key: 'tr_kyk', name: 'KYK burs', provider: { fr: 'Ministère de la Jeunesse et des Sports', en: 'Ministry of Youth and Sports' }, url: 'https://kygm.gsb.gov.tr', amount: { fr: 'bourse ou prêt mensuel', en: 'monthly grant or loan' },
      about: { fr: 'Selon la situation de la famille. Une place en résidence publique se demande aussi.', en: 'Based on your family’s situation. You can also apply for a public dormitory.' }, next: { fr: 'La demande se fait sur e-Devlet à l’automne.', en: 'You apply on e-Devlet in autumn.' } },
  ] },
};

const STAGE: Record<Situation['level'], Stage | null> = { lycee: 'licence', L1: 'licence', L2: 'licence', L3: 'licence', M1: 'master', M2: 'master', doctorat: 'doctorat', autre: null };
/** Revenu maximal pour la bourse italienne en 2026-2027, et le plafond régional le plus strict que nous ayons relevé. */
const ISEE_MAX = 28_339.88;
const ISEE_STRICT = 26_306.25;

/** Une aide ouverte à certains étrangers seulement : faut-il leur poser la question ? */
export const asksSettled = (study: Country) => !!STATE_AID[study]?.aids.some((a) => a.settled);
export const asksJob = (study: Country) => !!STATE_AID[study]?.aids.some((a) => a.eea === 'travail');

export function stateAid(s: Situation, stage: Stage | null = STAGE[s.level]): NationalReport {
  const { currency, aids } = STATE_AID[s.study]!;
  const european = EEA.includes(s.home);
  return { currency, echelon: null, aids: aids.map((x): AidResult => {
    const base = { key: x.key, name: x.name, provider: pick(x.provider), group: 'national' as const, annual: null, amountLabel: x.amount ? pick(x.amount) : '', countsInTotal: false, nextStep: pick(x.next), url: x.url };
    const open = x.everyone || s.home === s.study || (x.settled && s.settled) || (european && (x.eea === 'tous' || (x.eea === 'travail' && s.hasJob)));
    const problem = !open ? (european && x.eea === 'travail' ? 'Pour les Européens, il faut travailler sur place ou y vivre depuis plusieurs années.' : 'Réservée aux citoyens et à ceux qui ont un titre de séjour durable.')
      : x.stages && stage && !x.stages.includes(stage) ? 'N’existe pas pour votre niveau d’études.'
      : x.minAge && s.age < x.minAge ? t`Il faut avoir au moins ${x.minAge} ans.`
      : x.maxAge && s.age > x.maxAge ? t`Il faut avoir ${x.maxAge} ans au plus.`
      : x.publicOnly && !s.publicUni ? 'Réservée aux établissements publics ou à but non lucratif.' : null;
    if (problem) return { ...base, verdict: 'non', reason: problem, amountLabel: '' };
    const check: AidResult = { ...base, verdict: 'a_verifier', reason: pick(x.about) };
    if (x.key === 'nl_basis') {
      const month = s.livesAway ? 324.52 : 130.21;
      return { ...check, verdict: 'oui', annual: { min: Math.round(month * 12), max: Math.round(month * 12) }, amountLabel: t`${s.livesAway ? 325 : 130} € par mois`, countsInTotal: true };
    }
    if (x.key === 'it_dsu' && s.isee !== null) {
      if (s.isee > ISEE_MAX) return { ...base, verdict: 'non', reason: 'Votre ISEE dépasse le plafond national de 28 339,88 €.', amountLabel: '' };
      const full = s.livesAway ? 7171 : 2890;
      // Au-dessus des deux tiers du plafond, la bourse baisse peu à peu jusqu'à la moitié.
      const annual = { min: s.isee > (ISEE_MAX * 2) / 3 ? Math.round(full / 2) : full, max: full };
      if (s.isee > ISEE_STRICT) return { ...check, reason: 'Votre ISEE passe sous le plafond national, mais certaines régions en ont fixé un plus bas. Lisez l’appel de la vôtre.' };
      return { ...check, verdict: 'oui', annual, countsInTotal: true, reason: 'Votre ISEE passe sous le plafond. Il reste à respecter la limite de patrimoine et à valider assez de crédits.' };
    }
    if (x.key === 'ie_susi' && s.householdIncome !== null && s.householdIncome > 120_000) return { ...base, verdict: 'non', reason: 'Le revenu du foyer dépasse 120 000 €, la limite la plus haute.', amountLabel: '' };
    return check;
  }) };
}
