import type { Situation } from '@educonnect/core';
import { DEFAULT_SITUATION, DESTINATION_CODES, ECHELONS, EEA, STATE_AID, asksJob, asksSettled, t } from '@educonnect/core';
import { Redirect, useLocalSearchParams, useRouter } from 'expo-router';
import { Check } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { create } from 'zustand';
import { updateSettings } from '@/lib/settings';
import { useSituation } from '@/lib/situation';
import { CountryList } from '@/ui/country';
import { Button, Field, LinkText, Page, T, s } from '@/ui/kit';
import { GUTTER, color } from '@/ui/theme';

type Option = { value: unknown; label: string; hint?: string };
type NumberField = { key: 'age' | 'householdIncome' | 'siblings' | 'siblingsInHigherEd' | 'distanceKm' | 'rent' | 'monthlyIncome' | 'isee'; label: string; hint?: string; suffix?: string; min: number; max: number; when?: (x: Situation) => boolean };
type Flag = 'bacTresBien' | 'bourseLyceeEtMobilite' | 'changeRegionMaster' | 'hasWorked' | 'hardship' | 'farFromHome' | 'hasJob' | 'livesAway';
type Step = { title: string; help?: string; when?: (x: Situation) => boolean } & (
  | { kind: 'pays'; key: 'home' | 'study' | 'target'; skip?: string }
  | { kind: 'choix'; key: keyof Situation; options: Option[] }
  | { kind: 'nombres'; fields: NumberField[]; skip?: string }
  | { kind: 'cases'; options: { key: Flag; label: string; when?: (x: Situation) => boolean }[] }
);
const fr = (x: Situation) => x.study === 'FR';
const ma = (x: Situation) => x.study === 'MA';
const inEea = (x: Situation) => EEA.includes(x.home);
/** Un étranger installé dans un pays dont les aides publiques lui sont parfois ouvertes. */
const foreigner = (x: Situation) => !!STATE_AID[x.study] && x.home !== x.study;
const canGetBourse = (x: Situation) => fr(x) && x.status === 'etudiant' && x.bourse !== 'oui' && x.age < 28 && (inEea(x) || x.taxHomeTwoYears);
const rents = (x: Situation) => fr(x) && x.housing !== 'parents';

const STEPS: Step[] = [
  { kind: 'pays', key: 'home', title: 'Quelle est votre nationalité ?', help: 'Beaucoup de bourses en dépendent. Plusieurs nationalités ? Refaites le test avec l’autre.' },
  { kind: 'pays', key: 'study', title: 'Dans quel pays étudiez-vous ?', help: 'Pas encore étudiant ? Choisissez là où vous vivez.' },
  { kind: 'nombres', title: 'Quel âge avez-vous ?', fields: [{ key: 'age', label: 'Votre âge', suffix: 'ans', min: 14, max: 80 }] },
  { kind: 'choix', key: 'level', title: 'Où en êtes-vous ?', options: [{ value: 'lycee', label: 'Au lycée, ou bac en poche' }, { value: 'L1', label: 'Première année d’études supérieures' }, { value: 'L2', label: 'Deuxième année' }, { value: 'L3', label: 'Troisième année ou plus' }, { value: 'M1', label: 'Première année de master' }, { value: 'M2', label: 'Deuxième année de master' }, { value: 'doctorat', label: 'Doctorat' }, { value: 'autre', label: 'Autre formation' }] },
  { kind: 'choix', key: 'studyAbroad', title: 'Voulez-vous étudier à l’étranger ?', help: 'Nous chercherons les bourses internationales ouvertes à votre nationalité.', options: [{ value: true, label: 'Oui, ou peut-être' }, { value: false, label: 'Non' }] },
  { kind: 'choix', key: 'nextStage', when: (x) => x.studyAbroad, title: 'Pour quel diplôme ?', options: [{ value: 'licence', label: 'Licence' }, { value: 'master', label: 'Master' }, { value: 'doctorat', label: 'Doctorat' }] },
  { kind: 'pays', key: 'target', when: (x) => x.studyAbroad, title: 'Dans quel pays aimeriez-vous partir ?', help: 'Vous verrez les frais, l’argent à prouver pour le visa et les aides ouvertes aux étrangers.', skip: 'Je ne sais pas encore' },
  { kind: 'choix', key: 'settled', when: (x) => foreigner(x) && asksSettled(x.study), title: 'Avez-vous un titre de séjour durable ?', help: 'Résident permanent, réfugié, ou installé depuis plusieurs années. Un simple permis d’études ne compte pas.', options: [{ value: true, label: 'Oui' }, { value: false, label: 'Non' }] },
  { kind: 'nombres', when: (x) => x.study === 'IT', title: 'Quel est votre ISEE universitaire ?', help: 'Un CAF le calcule gratuitement. Étudiant étranger : demandez l’ISEE « parificato ».', skip: 'Je ne l’ai pas encore', fields: [{ key: 'isee', label: 'ISEE', suffix: '€', min: 0, max: 1_000_000 }] },
  { kind: 'nombres', when: (x) => x.study === 'IE', title: 'Combien gagne votre foyer ?', help: 'Le revenu brut de l’année précédente, de vous et de vos parents.', skip: 'Je ne l’ai pas sous la main', fields: [{ key: 'householdIncome', label: 'Revenu du foyer', suffix: '€ par an', min: 0, max: 10_000_000 }] },
  { kind: 'choix', key: 'publicUni', when: (x) => ma(x) || x.study === 'CA', title: 'Votre établissement est-il public ?', help: 'Pas encore inscrit ? Répondez pour celui que vous visez.', options: [{ value: true, label: 'Oui, public' }, { value: false, label: 'Non, privé' }] },
  { kind: 'choix', key: 'rsu', when: (x) => ma(x) && x.home === 'MA' && x.publicUni && (x.level === 'lycee' || x.level === 'L1'), title: 'Votre famille est-elle inscrite au RSU ?', help: 'Le Registre social unifié décide de la bourse Minhaty.', options: [{ value: 'oui', label: 'Oui' }, { value: 'non', label: 'Non' }, { value: 'ne_sais_pas', label: 'Je ne sais pas' }] },
  { kind: 'choix', key: 'status', when: fr, title: 'Vous êtes…', options: [{ value: 'etudiant', label: 'Étudiant' }, { value: 'alternant', label: 'En alternance', hint: 'Apprentissage ou contrat de professionnalisation' }] },
  { kind: 'choix', key: 'taxHomeTwoYears', when: (x) => fr(x) && !inEea(x), title: 'Vos parents déclarent-ils leurs impôts en France depuis au moins deux ans ?', options: [{ value: true, label: 'Oui' }, { value: false, label: 'Non' }] },
  { kind: 'choix', key: 'bourse', when: (x) => (fr(x) && x.status === 'etudiant') || (ma(x) && x.home === 'MA' && x.publicUni && x.level !== 'lycee'), title: 'Touchez-vous déjà une bourse de l’État ?', help: 'En France, celle du Crous. Au Maroc, Minhaty.', options: [{ value: 'oui', label: 'Oui' }, { value: 'non', label: 'Non' }, { value: 'ne_sais_pas', label: 'Je ne sais pas si j’y ai droit' }] },
  { kind: 'choix', key: 'echelon', when: (x) => fr(x) && x.status === 'etudiant' && x.bourse === 'oui', title: 'Quel est votre échelon ?', help: 'Il est écrit sur votre notification de bourse.', options: [...ECHELONS.map((e) => ({ value: e, label: e === '0bis' ? 'Échelon 0 bis' : t`Échelon ${e}` })), { value: null, label: 'Je ne sais plus' }] },
  { kind: 'nombres', when: canGetBourse, title: 'Combien gagne votre foyer ?', help: 'Cherchez « revenu brut global » sur le dernier avis d’imposition de vos parents.', skip: 'Je ne l’ai pas sous la main', fields: [{ key: 'householdIncome', label: 'Revenu brut global', suffix: '€ par an', min: 0, max: 10_000_000 }] },
  { kind: 'nombres', when: canGetBourse, title: 'Des frères et sœurs à charge ?', help: 'Comptez ceux qui sont rattachés au même foyer fiscal, sans vous compter.', fields: [{ key: 'siblings', label: 'Frères et sœurs à charge', min: 0, max: 15 }, { key: 'siblingsInHigherEd', label: 'Dont étudiants dans le supérieur', min: 0, max: 15 }] },
  { kind: 'nombres', when: canGetBourse, title: 'À quelle distance étudiez-vous ?', help: 'Entre le domicile de vos parents et votre lieu d’études.', fields: [{ key: 'distanceKm', label: 'Distance', suffix: 'km', min: 0, max: 20_000 }] },
  { kind: 'choix', key: 'housing', when: fr, title: 'Où habitez-vous ?', options: [{ value: 'parents', label: 'Chez mes parents ou un proche' }, { value: 'crous', label: 'En résidence Crous' }, { value: 'location', label: 'Dans un logement loué' }, { value: 'colocation', label: 'En colocation' }] },
  { kind: 'choix', key: 'zone', when: rents, title: 'Dans quel type de ville ?', options: [{ value: 'idf', label: 'Île-de-France' }, { value: 'grande_ville', label: 'Grande agglomération', hint: 'Plus de 100 000 habitants, Corse ou outre-mer' }, { value: 'autre', label: 'Ailleurs' }] },
  { kind: 'nombres', when: rents, title: 'Combien payez-vous de loyer ?', skip: 'Je ne sais pas encore', fields: [{ key: 'rent', label: 'Loyer, charges comprises', hint: 'En colocation, seulement votre part.', suffix: '€ par mois', min: 0, max: 10_000 }] },
  { kind: 'nombres', when: fr, title: 'Quelles sont vos ressources ?', help: 'Tout ce que vous recevez en moyenne : salaire, aide de vos parents, bourse.', skip: 'Je préfère passer', fields: [{ key: 'monthlyIncome', label: 'Ressources', suffix: '€ par mois', min: 0, max: 50_000 }] },
  {
    kind: 'cases', title: 'Êtes-vous dans l’un de ces cas ?', help: 'Cochez tout ce qui vous correspond, ou rien.', options: [
      { key: 'hardship', label: 'J’ai du mal à payer mon loyer, mes repas ou mes soins' },
      { key: 'hasWorked', label: 'J’ai travaillé au moins deux ans à temps plein', when: (x) => x.studyAbroad },
      { key: 'farFromHome', label: 'Ma famille habite hors de la ville où j’étudie', when: ma },
      { key: 'hasJob', label: 'J’ai un emploi rémunéré', when: (x) => ma(x) || (foreigner(x) && inEea(x) && asksJob(x.study)) },
      { key: 'livesAway', label: 'Je vis hors de chez mes parents', when: (x) => x.study === 'IT' || x.study === 'NL' },
      { key: 'bacTresBien', label: 'J’ai eu la mention très bien au bac', when: fr },
      { key: 'bourseLyceeEtMobilite', label: 'J’étais boursier au lycée et j’ai changé d’académie', when: (x) => fr(x) && x.level === 'L1' },
      { key: 'changeRegionMaster', label: 'J’ai changé de région entre ma licence et mon master', when: (x) => fr(x) && x.level === 'M1' },
    ],
  },
];

/** Une réponse devenue sans objet, après un retour en arrière, ne doit pas fausser le calcul. */
function clean(x: Situation): Situation {
  const d = DEFAULT_SITUATION;
  const status = fr(x) ? x.status : 'etudiant';
  const bourse = status === 'alternant' || !(fr(x) || ma(x)) || (ma(x) && x.level === 'lycee') ? 'non' : x.bourse;
  return {
    ...x, status, bourse, echelon: fr(x) && bourse === 'oui' ? x.echelon : null, taxHomeTwoYears: fr(x) && !inEea(x) && x.taxHomeTwoYears,
    housing: fr(x) ? x.housing : d.housing, rent: rents(x) ? x.rent : null, bacTresBien: fr(x) && x.bacTresBien, monthlyIncome: fr(x) ? x.monthlyIncome : null,
    bourseLyceeEtMobilite: fr(x) && x.level === 'L1' && x.bourseLyceeEtMobilite, changeRegionMaster: fr(x) && x.level === 'M1' && x.changeRegionMaster,
    siblingsInHigherEd: Math.min(x.siblings, x.siblingsInHigherEd), hasWorked: x.studyAbroad && x.hasWorked, farFromHome: ma(x) && x.farFromHome, hasJob: (ma(x) || (foreigner(x) && inEea(x) && asksJob(x.study))) && x.hasJob,
    settled: foreigner(x) && asksSettled(x.study) && x.settled, livesAway: (x.study === 'IT' || x.study === 'NL') && x.livesAway, isee: x.study === 'IT' ? x.isee : null,
    householdIncome: canGetBourse(x) || x.study === 'IE' ? x.householdIncome : null, target: x.studyAbroad && x.target !== x.study ? x.target : null,
  };
}

/** Brouillon partagé par les écrans successifs du questionnaire, un par question. */
interface Draft { draft: Situation; answered: Set<string>; texts: Partial<Record<string, string>>; started: boolean }
const useDraft = create<Draft>(() => ({ draft: DEFAULT_SITUATION, answered: new Set(), texts: {}, started: false }));
function begin() {
  const { situation, done } = useSituation.getState();
  useDraft.setState({
    draft: situation, started: true,
    // Rien n'est présélectionné la première fois : une réponse par défaut serait prise pour la leur.
    answered: new Set(done ? Object.keys(situation) : []),
    texts: done ? Object.fromEntries(Object.entries(situation).filter(([, v]) => typeof v === 'number').map(([k, v]) => [k, String(v)])) : {},
  });
}

export default function Simulator() {
  const { q: param } = useLocalSearchParams<{ q?: string }>();
  const index = Math.max(0, Number(param) || 0);
  const started = useDraft((x) => x.started);
  useEffect(() => { if (index === 0) begin(); }, [index]);
  if (index > 0 && !started) return <Redirect href="/simulateur" />;
  return <Question index={index} />;
}

function Question({ index }: { index: number }) {
  const router = useRouter();
  const { draft, answered, texts } = useDraft();
  const setDraft = (value: Situation) => useDraft.setState({ draft: value });
  const setTexts = (value: Draft['texts']) => useDraft.setState({ texts: value });
  const [error, setError] = useState<{ key: string; text: string } | null>(null);

  const steps = STEPS.filter((x) => !x.when || x.when(draft));
  const position = Math.min(index, steps.length - 1);
  // L'écran garde sa question même si une réponse suivante change la liste.
  const [step] = useState<Step>(() => steps[position]!);
  const last = position >= steps.length - 1;

  function next(value: Situation) {
    setError(null);
    const list = STEPS.filter((x) => !x.when || x.when(value));
    const here = list.indexOf(step);
    if (here < list.length - 1) { router.push({ pathname: '/simulateur', params: { q: String(here + 1) } }); return; }
    useSituation.getState().save(clean(value));
    updateSettings({ country: value.study });
    if (router.canDismiss()) router.dismissAll();
    router.push('/droits');
  }
  function choose(key: keyof Situation, value: unknown) {
    const updated = { ...draft, [key]: value, ...(key === 'home' && !answered.has('study') ? { study: value } : {}) } as Situation;
    useDraft.setState({ draft: updated, answered: new Set(answered).add(key).add(key === 'home' ? 'study' : key) }); next(updated);
  }
  function submitNumbers(fields: NumberField[]) {
    const patch: Record<string, number> = {};
    for (const f of fields) {
      const raw = (texts[f.key] ?? '').replace(/[\s\u202f€]/g, '').replace(',', '.');
      const n = Number(raw);
      if (raw === '' || !Number.isFinite(n) || n < f.min || n > f.max) {
        setError({ key: f.key, text: raw === '' ? 'Indiquez un nombre. Mettez 0 si besoin.' : t`Indiquez un nombre entre ${f.min} et ${f.max}.` }); return;
      }
      patch[f.key] = Math.round(n);
    }
    if ((patch.siblingsInHigherEd ?? 0) > (patch.siblings ?? 99)) { setError({ key: 'siblingsInHigherEd', text: 'Ce nombre ne peut pas dépasser celui du dessus.' }); return; }
    const updated = { ...draft, ...patch } as Situation;
    setDraft(updated); next(updated);
  }

  const bar = (
    <View style={q.track} accessibilityRole="progressbar" accessibilityValue={{ min: 0, max: steps.length, now: position + 1 }} accessibilityLabel={t`Question ${position + 1} sur ${steps.length}`}>
      <View style={[q.fill, { width: `${((position + 1) / steps.length) * 100}%` }]} />
    </View>
  );
  if (step.kind === 'pays') {
    return (
      <CountryList value={answered.has(step.key) ? draft[step.key] : null} first={step.key === 'target' ? DESTINATION_CODES.filter((c) => c !== draft.study) : undefined} onPick={(code) => choose(step.key, code)}
        header={<View style={q.countryHead}>{bar}<T v="h1">{step.title}</T>{step.help ? <T c={color.encreDouce}>{step.help}</T> : null}{step.skip ? <LinkText label={step.skip} onPress={() => choose(step.key, null)} /> : null}</View>} />
    );
  }
  const footer = step.kind === 'choix' ? undefined : (
    <>
      <Button label={last ? 'Voir mes aides' : 'Continuer'} onPress={() => (step.kind === 'nombres' ? submitNumbers(step.fields) : next(draft))} />
      {step.kind === 'nombres' && step.skip ? (
        <View><LinkText centered label={step.skip} onPress={() => {
          const updated = { ...draft, ...Object.fromEntries(step.fields.map((f) => [f.key, null])) } as Situation;
          setDraft(updated); setTexts({ ...texts, ...Object.fromEntries(step.fields.map((f) => [f.key, ''])) }); next(updated);
        }} /></View>
      ) : null}
    </>
  );
  return (
    <Page inline footer={footer}>
      {bar}
      <View style={q.head}><T v="h1">{step.title}</T>{step.help ? <T c={color.encreDouce}>{step.help}</T> : null}</View>
      {step.kind === 'choix' ? <View accessibilityRole="radiogroup" style={q.list}>{step.options.map((o) => {
        const on = answered.has(step.key) && draft[step.key] === o.value;
        return (
          <Pressable key={String(o.value)} accessibilityRole="radio" accessibilityState={{ checked: on }} onPress={() => choose(step.key, o.value)} style={({ pressed }) => [q.option, (on || pressed) && q.on]}>
            <View style={s.flex}><T v="fort">{o.label}</T>{o.hint ? <T v="petit" c={color.encreDouce}>{o.hint}</T> : null}</View>
            {on ? <Check size={20} color={color.encre} /> : null}
          </Pressable>
        );
      })}</View> : null}
      {step.kind === 'cases' ? <View style={q.list}>{step.options.filter((o) => !o.when || o.when(draft)).map((o) => {
        const on = draft[o.key];
        return (
          <Pressable key={o.key} accessibilityRole="checkbox" accessibilityState={{ checked: on }} onPress={() => setDraft({ ...draft, [o.key]: !on })} style={[q.option, on && q.on]}>
            <View style={[q.box, on && q.boxOn]}>{on ? <Check size={16} color={color.papier} strokeWidth={3} /> : null}</View><T style={s.flex}>{o.label}</T>
          </Pressable>
        );
      })}</View> : null}
      {step.kind === 'nombres' ? <View style={q.fields}>{step.fields.map((f, i) => (
        <Field key={f.key} label={f.label} hint={f.hint} suffix={f.suffix} inputMode="numeric" autoFocus={i === 0} value={texts[f.key] ?? ''} error={error?.key === f.key ? error.text : null}
          onChangeText={(v) => { setTexts({ ...texts, [f.key]: v }); setError(null); }} onSubmitEditing={() => submitNumbers(step.fields)} returnKeyType="next" />
      ))}</View> : null}
    </Page>
  );
}
const q = StyleSheet.create({
  countryHead: { paddingHorizontal: GUTTER, gap: 8 },
  track: { height: 8, backgroundColor: color.marge, borderRadius: 4, marginTop: 8, marginBottom: 12, overflow: 'hidden' }, fill: { height: 8, backgroundColor: color.jaune, borderRadius: 4 },
  head: { gap: 8, marginTop: 16, marginBottom: 24 }, list: { gap: 10 }, fields: { gap: 20 },
  option: { minHeight: 58, flexDirection: 'row', alignItems: 'center', gap: 14, borderWidth: 1.5, borderColor: color.ligne, borderRadius: 12, paddingHorizontal: 16, paddingVertical: 12 },
  on: { backgroundColor: color.jaune, borderColor: color.jaune },
  box: { width: 24, height: 24, borderRadius: 6, borderWidth: 1.5, borderColor: color.encreDouce, alignItems: 'center', justifyContent: 'center' }, boxOn: { backgroundColor: color.tableau, borderColor: color.tableau },
});
