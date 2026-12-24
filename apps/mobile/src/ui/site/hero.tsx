import type { Deal, Opportunity, Page as Paged } from '@educonnect/core';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View, useWindowDimensions } from 'react-native';
import { api } from '@/lib/api';
import { AREAS } from '@/lib/areas';
import { useSettings } from '@/lib/settings';
import { Button, Field, Mark, T } from '../kit';
import { color } from '../theme';
import { A, TextLink, Wrap } from './parts';

/** Le premier écran dit tout ce que le site contient, et permet de chercher dedans. */
export function Hero() {
  const router = useRouter();
  const small = useWindowDimensions().width < 1180;
  const [q, setQ] = useState('');
  const search = () => { if (q.trim()) router.push({ pathname: '/aides', params: { q: q.trim() } }); };
  return (
    <View style={h.hero}><Wrap style={[h.in, small && { gap: 40 }]}>
      <View style={h.say}>
        <T v="geant" c={color.papier} style={[h.headline, small && { fontSize: 48, lineHeight: 52 }]}>Étudier sans se ruiner.</T>
        <T c={color.papier} style={h.lead}>Bourses, cours et logiciels gratuits, réductions et entraide entre étudiants. Dans votre pays ou à l’étranger.</T>
        <View style={h.search}>
          <View style={h.box}><Field label="Que cherchez-vous ?" bare value={q} onChangeText={setQ} onSubmitEditing={search} placeholder="Bourse, logement, Python…" returnKeyType="search" /></View>
          <Button kind="jaune" label="Chercher" onPress={search} />
        </View>
      </View>
      <View role="list" style={h.list}>{AREAS.map((x) => (
        <A key={x.title} href={x.href} hover={h.over} style={h.area}>
          <View style={h.name}><Mark v="h2" tone={x.tone}>{x.title}</Mark></View>
          <T v="petit" c={color.papier} style={h.detail}>{x.detail}</T>
        </A>
      ))}</View>
    </Wrap></View>
  );
}

/** De vrais exemples, tirés du catalogue : ce qu'un étudiant peut utiliser aujourd'hui. */
export function Today() {
  const country = useSettings((x) => x.country);
  const where = country ? `&country=${country}` : '';
  const free = useQuery({ queryKey: ['opportunities', 'gratuit', country], queryFn: async () => (await Promise.all(['logiciel', 'cours'].map((k) => api.get<Paged<Opportunity>>(`/opportunities?kind=${k}&limit=3${where}`)))).flatMap((p) => p.items) });
  const deals = useQuery({ queryKey: ['deals', 'accueil', country], queryFn: () => api.get<Paged<Deal>>(`/deals?limit=4${where}`) });
  if (!free.data?.length || !deals.data?.items.length) return null;
  return (
    <Wrap style={h.today}>
      <View style={h.free}>
        <T v="h1" style={h.big}>Gratuit pour les étudiants</T>
        <View style={h.grid}>{free.data.map((o) => <A key={o.id} href={`/fiche/${o.id}`} style={h.item}><T v="h3">{o.title}</T><T v="petit" c={color.encreDouce} numberOfLines={3}>{o.summary}</T></A>)}</View>
        <TextLink href="/aides?type=logiciel" label="Voir tous les logiciels et les cours" />
      </View>
      <View style={h.less}>
        <T v="h1" style={h.big}>Payer moins</T>
        <View>{deals.data.items.map((d) => <A key={d.id} href={`/plan/${d.id}`} style={h.deal}><T v="fort" style={h.dealName}>{d.title}</T><Mark style={h.offer}>{d.offerLabel}</Mark></A>)}</View>
        <TextLink href="/bons-plans" label="Voir tous les bons plans" />
      </View>
    </Wrap>
  );
}
const h = StyleSheet.create({
  hero: { backgroundColor: color.tableau, paddingTop: 56, paddingBottom: 72 }, in: { flexDirection: 'row', gap: 80, alignItems: 'center' },
  say: { flex: 1.1, gap: 24 }, headline: { fontSize: 68, lineHeight: 70, letterSpacing: -2 }, lead: { fontSize: 19, lineHeight: 29, maxWidth: 480 },
  search: { flexDirection: 'row', gap: 10, maxWidth: 520, marginTop: 6 }, box: { flex: 1 },
  list: { flex: 1 }, area: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 62, paddingHorizontal: 12, marginHorizontal: -12, borderBottomWidth: 1, borderBottomColor: 'rgba(191, 240, 208, 0.28)' }, over: { backgroundColor: color.tableauFonce },
  name: { width: 268 }, detail: { flex: 1 },
  today: { marginTop: 88, flexDirection: 'row', gap: 80 }, free: { flex: 1.7, gap: 20 }, less: { flex: 1, gap: 20 }, big: { fontSize: 34, lineHeight: 40, letterSpacing: -0.8 },
  grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 24, rowGap: 8, marginHorizontal: -12 }, item: { width: '47%', gap: 4, padding: 12, borderRadius: 10 },
  deal: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: 16, minHeight: 60, paddingHorizontal: 12, marginHorizontal: -12, borderBottomWidth: 1, borderBottomColor: color.ligne }, dealName: { flex: 1 }, offer: { alignSelf: 'center' },
});
