import type { AidResult, Opportunity, Page as Paged, Post, Situation } from '@educonnect/core';
import { COUNTRIES, DEFAULT_SITUATION, DESTINATIONS, DESTINATION_CODES, SCHOLARSHIPS, countryName, evaluate, hasGuide, pick, t, tr } from '@educonnect/core';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { api } from '@/lib/api';
import { countdown, daysUntil } from '@/lib/format';
import { suggestedCountry, updateSettings, useSettings } from '@/lib/settings';
import { useSituation } from '@/lib/situation';
import { AuthorLine } from '../items';
import { Button, Mark, T } from '../kit';
import { color } from '../theme';
import { Compare } from './compare';
import { SiteFooter } from './footer';
import { Hero, Today } from './hero';
import { A, Blank, TextLink, Wrap } from './parts';

const ANY = '';
const HOSTS = new Map(SCHOLARSHIPS.map((x) => [x.key, x.hosts]));
const SHOWN = 5;

/** L'accueil du site : tout ce qu'on y trouve d'abord, puis chaque partie avec de vraies données. */
export function SiteHome() {
  const country = useSettings((x) => x.country);
  const deadlines = useQuery({ queryKey: ['opportunities', 'accueil', country], queryFn: () => api.get<Paged<Opportunity>>(`/opportunities?sort=echeance&limit=4${country ? `&country=${country}` : ''}`) });
  const posts = useQuery({ queryKey: ['posts', 'accueil'], queryFn: () => api.get<Paged<Post>>('/community/posts?limit=3') });
  return (
    <ScrollView style={h.page}>
      <Hero />
      <Today />
      <Finder />
      <Wrap style={h.section}>
        <View style={h.title}><T v="h1" style={h.big}>Comparer les pays</T><T c={color.encreDouce} style={h.lead}>Ce qu’il faut avoir sur son compte, le travail autorisé et le temps pour rester ensuite. Ouvrez un pays pour ses frais et ses bourses.</T></View>
        <Compare codes={DESTINATION_CODES.filter((c) => c !== country).slice(0, 6)} />
        <TextLink href="/destinations" label={t`Voir les ${DESTINATION_CODES.length} pays`} />
      </Wrap>
      {deadlines.data?.items.length ? (
        <View style={h.band}><Wrap>
          <T v="h1" style={h.big}>Dates à ne pas manquer</T>
          <View style={h.dates}>{deadlines.data.items.map((o) => (
            <A key={o.id} href={`/fiche/${o.id}`} hover={h.dateOver} style={h.date}>
              <T raw v="h1" style={h.when}>{countdown(o.deadline!)}</T>
              <T v="h3">{o.title}</T><T>{o.amountLabel}</T>
            </A>
          ))}</View>
        </Wrap></View>
      ) : null}
      {posts.data?.items.length ? (
        <Wrap style={h.section}>
          <View style={h.title}><T v="h1" style={h.big}>Des étudiants en parlent</T><TextLink href="/forum" label="Ouvrir le forum" /></View>
          <View style={h.posts}>{posts.data.items.map((p) => <A key={p.id} href={`/post/${p.id}`} style={h.post}><AuthorLine author={p.author} date={p.createdAt} /><T raw numberOfLines={5}>{p.body}</T></A>)}</View>
        </Wrap>
      ) : null}
      <SiteFooter />
    </ScrollView>
  );
}

function Finder() {
  const small = useWindowDimensions().width < 1180;
  const size = small ? 25 : 34;
  const router = useRouter();
  const saved = useSituation((x) => x.situation);
  const done = useSituation((x) => x.done);
  const [form, setForm] = useState(() => ({ home: done ? saved.home : suggestedCountry ?? 'MA', target: (done && saved.target) || ANY, stage: done ? saved.nextStage : ('master' as Situation['nextStage']), age: done ? saved.age : 22 }));
  const set = <K extends keyof typeof form>(key: K, value: (typeof form)[K]) => setForm((f) => ({ ...f, [key]: value }));
  const situation = useMemo((): Situation => ({
    ...(done && saved.home === form.home ? saved : { ...DEFAULT_SITUATION, study: form.home, level: 'L3' as const }),
    home: form.home, studyAbroad: true, nextStage: form.stage, age: form.age, target: form.target || null,
  }), [form, done, saved]);
  const found = useMemo((): AidResult[] => {
    const r = evaluate(situation);
    const there = (x: AidResult) => { const hosts = HOSTS.get(x.key) ?? []; return !form.target || hosts.length === 0 || hosts.includes(form.target); };
    return [...r.abroad.filter((x) => x.verdict !== 'non' && there(x)), ...r.target];
  }, [situation, form.target]);
  const countries = useMemo(() => COUNTRIES.map((c) => ({ value: c, label: countryName(c) })).sort((a, b) => a.label.localeCompare(b.label)), []);
  const targets = useMemo(() => [{ value: ANY, label: tr('n’importe quel pays') }, ...DESTINATION_CODES.map((c) => ({ value: c, label: countryName(c) })).sort((a, b) => a.label.localeCompare(b.label))], []);
  function open() {
    useSituation.getState().save(situation); updateSettings({ country: situation.study }); router.push('/droits');
  }
  return (
    <View style={h.hero}><Wrap style={[h.heroIn, small && { gap: 40 }]}>
      <View style={h.ask}>
        <T v="h1" c={color.papier} style={h.big}>Quelles bourses pour vous ?</T>
        <View style={h.lines}>
          <Blank size={size} label="Ma nationalité :" value={form.home} options={countries} onChange={(v) => set('home', v)} />
          <Blank size={size} label="Je veux étudier ici :" value={form.target} options={targets} onChange={(v) => set('target', v)} />
          <Blank size={size} label="Diplôme visé :" value={form.stage} options={[{ value: 'licence', label: tr('Licence') }, { value: 'master', label: tr('Master') }, { value: 'doctorat', label: tr('Doctorat') }]} onChange={(v) => set('stage', v as Situation['nextStage'])} />
          <Blank size={size} label="Mon âge :" value={String(form.age)} options={Array.from({ length: 50 }, (_, i) => ({ value: String(i + 16), label: String(i + 16) }))} onChange={(v) => set('age', Number(v))} />
        </View>
        <T c={color.menthe}>Sans compte. Vos réponses restent sur votre appareil.</T>
      </View>
      <View style={h.sheet} aria-live="polite">
        <Mark v="h1">{found.length === 1 ? t`1 bourse pour vous` : t`${found.length} bourses pour vous`}</Mark>
        {found.length ? <View>{found.slice(0, SHOWN).map((x) => (
          <View key={x.key} style={h.result}>
            <View style={h.what}><T v="fort">{x.name}</T><T v="petit" c={color.encreDouce}>{x.amountLabel || x.provider}</T></View>
            {x.deadline && daysUntil(x.deadline) >= 0 ? <T v="petitFort" c={daysUntil(x.deadline) <= 14 ? color.alerte : color.encre} style={h.days}>{countdown(x.deadline)}</T> : null}
          </View>
        ))}</View> : <T>Rien de connu pour ce choix. Essayez un autre pays ou un autre diplôme.</T>}
        {form.target && hasGuide(form.target) ? <T v="petit"><T v="petitFort">Argent à prouver pour le visa</T>{`  ${pick(DESTINATIONS[form.target]!.funds)}`}</T> : null}
        <Button label={found.length > SHOWN ? t`Voir les ${found.length} et comment les demander` : 'Voir comment les demander'} onPress={open} />
      </View>
    </Wrap></View>
  );
}
const h = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.papier },
  hero: { marginTop: 88, backgroundColor: color.tableau, paddingVertical: 64 }, heroIn: { flexDirection: 'row', gap: 72, alignItems: 'flex-start' }, ask: { flex: 1.25, gap: 36 },
  lines: { gap: 14 },
  sheet: { flex: 1, minHeight: 440, gap: 18, padding: 28, borderRadius: 16, backgroundColor: color.papier, justifyContent: 'space-between' },
  result: { flexDirection: 'row', alignItems: 'center', gap: 16, paddingVertical: 11, borderBottomWidth: 1, borderBottomColor: color.ligne }, what: { flex: 1 }, days: { fontVariant: ['tabular-nums'] },
  section: { marginTop: 88, gap: 28 }, title: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end', gap: 48 }, big: { fontSize: 40, lineHeight: 46, letterSpacing: -1 }, lead: { flex: 1, maxWidth: 520 },
  band: { marginTop: 96, paddingVertical: 60, backgroundColor: color.jaune }, dates: { flexDirection: 'row', gap: 20, marginTop: 28 },
  date: { flex: 1, gap: 4, paddingTop: 16, borderTopWidth: 3, borderTopColor: color.encre }, dateOver: { opacity: 0.65 }, when: { fontSize: 30, lineHeight: 38, marginBottom: 6 },
  posts: { flexDirection: 'row', gap: 24 }, post: { flex: 1, gap: 14, padding: 16, margin: -16, marginBottom: 0, borderRadius: 14 },
});
