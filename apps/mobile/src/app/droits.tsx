import type { AidResult } from '@educonnect/core';
import { BOURSE_YEAR, countryName, evaluate, hasGuide, t } from '@educonnect/core';
import { useQueryClient } from '@tanstack/react-query';
import { Redirect, useRouter } from 'expo-router';
import { ChevronDown, ChevronUp } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { api } from '@/lib/api';
import { confirmAction, openUrl } from '@/lib/hooks';
import { useSituation } from '@/lib/situation';
import { Amount, Board } from '@/ui/board';
import { Facts } from '@/ui/destination';
import { Deadline } from '@/ui/items';
import { Button, LinkText, Mark, Notice, Page, T, s, useWide } from '@/ui/kit';
import { GUTTER, MAX_WIDTH, SITE_WIDTH, color } from '@/ui/theme';

function Aid({ aid }: { aid: AidResult }) {
  const router = useRouter();
  const wide = useWide();
  const client = useQueryClient();
  const [busy, setBusy] = useState(false);
  async function open() {
    if (!aid.url) return;
    setBusy(true);
    try {
      const { id } = await client.fetchQuery({ queryKey: ['opportunity', 'aide', aid.key], queryFn: () => api.get<{ id: string }>(`/opportunities/by-aid/${aid.key}`), staleTime: Infinity });
      router.push(`/fiche/${id}`);
    } catch { await openUrl(aid.url); } finally { setBusy(false); }
  }
  return (
    <View style={[d.aid, wide && d.half]}>
      <T v="h3">{aid.name}</T>
      {aid.amountLabel ? <Mark tone={aid.verdict === 'oui' ? color.jaune : color.marge}>{aid.amountLabel}</Mark> : null}
      {aid.deadline ? <Deadline date={aid.deadline} /> : null}
      <T>{aid.reason}</T><T c={color.encreDouce}>{aid.nextStep}</T>
      {aid.url ? <Button kind="contour" busy={busy} label="Voir comment faire" onPress={() => void open()} style={d.button} /> : null}
    </View>
  );
}

export default function Rights() {
  const router = useRouter();
  const wide = useWide();
  const { situation, done, erase } = useSituation();
  const report = useMemo(() => evaluate(situation), [situation]);
  const [showNo, setShowNo] = useState(false);
  if (!done) return <Redirect href="/simulateur" />;
  const pickFrom = (list: AidResult[], v: AidResult['verdict']) => list.filter((a) => a.verdict === v);
  const country = countryName(situation.study);
  const sure = pickFrom(report.national, 'oui');
  const check = pickFrom(report.national, 'a_verifier');
  const abroad = pickFrom(report.abroad, 'a_verifier');
  const no = [...pickFrom(report.national, 'non'), ...pickFrom(report.abroad, 'non')];
  const notice = report.coverage === 'detail'
          ? t`Estimation faite avec les règles ${BOURSE_YEAR} (${country}). Seul l’organisme qui verse l’aide peut confirmer. Le total ne compte que ce qui est chiffrable et probable.`
          : report.coverage === 'office'
            ? t`${country} : nous n’avons pas encore les règles détaillées, donc aucun montant n’est calculé. Voici l’organisme officiel et ce qui vous est ouvert ailleurs.`
            : t`${country} : nous n’avons pas encore d’organisme vérifié pour ce pays. Voici ce qui existe presque partout, et les bourses internationales.`;
  return (
    <Page padded={false}>
      <Board>{wide ? <View style={d.board}><Amount report={report} /><T c={color.menthe} style={d.notice}>{notice}</T></View> : <Amount report={report} />}</Board>
      <View style={[d.body, wide && d.wide]}>
        {wide ? null : <Notice>{notice}</Notice>}
        {sure.length ? <View><T v="h2">Vous semblez y avoir droit</T><View style={wide && d.grid}>{sure.map((a) => <Aid key={a.key} aid={a} />)}</View></View> : null}
        {check.length ? <View><T v="h2">À vérifier</T><View style={wide && d.grid}>{check.map((a) => <Aid key={a.key} aid={a} />)}</View></View> : null}
        {situation.target ? <View style={d.target}><T v="h2">{t`Étudier dans ce pays : ${countryName(situation.target)}`}</T>
          {hasGuide(situation.target) ? <><Facts code={situation.target} short /><Button kind="contour" label="Lire le guide du pays" onPress={() => router.push(`/destination/${situation.target}`)} style={d.button} /></> : <T c={color.encreDouce}>Nous n’avons pas encore de guide pour ce pays. Commencez par le site de son ambassade.</T>}
          <View style={wide && d.grid}>{report.target.map((a) => <Aid key={a.key} aid={a} />)}</View></View> : null}
        {abroad.length ? <View><T v="h2">Bourses pour étudier à l’étranger</T><T c={color.encreDouce}>Vous remplissez les conditions que nous connaissons. Elles se gagnent sur dossier.</T><View style={wide && d.grid}>{abroad.map((a) => <Aid key={a.key} aid={a} />)}</View></View> : null}
        {no.length ? <View>
          <Pressable accessibilityRole="button" accessibilityState={{ expanded: showNo }} onPress={() => setShowNo(!showNo)} style={d.toggle}>
            <T v="h2" style={s.flex}>{t`Pas pour vous (${no.length})`}</T>{showNo ? <ChevronUp size={22} color={color.tableau} /> : <ChevronDown size={22} color={color.tableau} />}
          </Pressable>
          {showNo ? no.map((a) => <View key={a.key} style={d.no}><T v="fort">{a.name}</T><T c={color.encreDouce}>{a.reason}</T></View>) : null}
        </View> : null}
        <Button label="Modifier mes réponses" kind="contour" onPress={() => router.push('/simulateur')} />
        <LinkText label="Effacer mes réponses" c={color.alerte} onPress={() => confirmAction('Effacer vos réponses ?', 'Elles n’existent que sur cet appareil.', 'Effacer', () => { erase(); router.replace('/'); })} />
      </View>
    </Page>
  );
}
const d = StyleSheet.create({
  target: { gap: 12 }, body: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', padding: GUTTER, gap: 32 }, aid: { gap: 7, paddingVertical: 20, borderBottomWidth: 1, borderBottomColor: color.ligne }, button: { marginTop: 6, alignSelf: 'flex-start', minHeight: 46 },
  board: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', gap: 64 }, notice: { flex: 1, maxWidth: 460 },
  wide: { maxWidth: SITE_WIDTH + GUTTER * 2, paddingTop: 40, gap: 48 }, grid: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 40 }, half: { width: '48%' },
  toggle: { flexDirection: 'row', alignItems: 'center', minHeight: 48 }, no: { paddingVertical: 14, gap: 2, borderBottomWidth: 1, borderBottomColor: color.ligne },
});
