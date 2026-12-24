import { CHECKED, DESTINATIONS, SCHOLARSHIPS, STATE_AID, countryName, flag, hasGuide, pick, t, tr } from '@educonnect/core';
import { Redirect, Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { ExternalLink } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { formatDay } from '@/lib/format';
import { openUrl } from '@/lib/hooks';
import { useSituation } from '@/lib/situation';
import { usePageTitle } from '@/lib/title';
import { Facts } from '@/ui/destination';
import { openAid } from '@/lib/aid';
import { Button, Notice, Page, Row, T, useWide } from '@/ui/kit';
import { color } from '@/ui/theme';

/** Le guide d'un pays, écrit pour quelqu'un qui n'y habite pas encore. */
export default function DestinationScreen() {
  const { code = '' } = useLocalSearchParams<{ code: string }>();
  const router = useRouter();
  const wide = useWide();
  const { situation, done } = useSituation();
  usePageTitle(hasGuide(code) ? countryName(code) : undefined);
  if (!hasGuide(code)) return <Redirect href="/destinations" />;
  const x = DESTINATIONS[code]!;
  const name = countryName(code);
  const aids = STATE_AID[code]?.aids ?? [];
  const open = aids.filter((a) => a.everyone);
  const locals = aids.filter((a) => !a.everyone);
  const scholarships = SCHOLARSHIPS.filter((b) => (b.hosts.includes(code) || b.hosts.length === 0) && (!done || ((!b.only || b.only.includes(situation.home)) && !b.except?.includes(situation.home))));
  const aid = (key: string, title: string, amount: string, url: string) => <Row key={key} title={title} detail={amount || undefined} onPress={() => void openAid(router, key, url)} />;
  const visa = <Button kind="contour" icon={ExternalLink} label="Lire les règles officielles du visa" onPress={() => void openUrl(x.visa)} />;
  return (
    <Page footer={<>
      {wide ? <View style={p.side}><T v="fort">Quelles bourses pour vous ?</T><T>Répondez à quelques questions : nous comparons votre nationalité, votre âge et votre niveau aux bourses internationales.</T><Button label="Trouver mes aides" onPress={() => router.push('/simulateur')} /></View> : null}
      <Button kind={wide ? 'contour' : 'plein'} icon={ExternalLink} label="Ouvrir le site officiel des études" onPress={() => void openUrl(x.site)} />
      {wide ? visa : null}
    </>}>
      <Stack.Screen options={{ title: tr('Étudier à l’étranger') }} />
      <View style={p.head}><T raw style={p.flag}>{flag(code)}</T><T raw v="h1">{name}</T></View>
      <Facts code={code} />
      <View style={p.section}><Notice><T v="fort">Notre conseil</T><T>{pick(x.tip)}</T></Notice></View>
      <View style={p.section}>
        <T v="h2">Bourses pour y aller</T>
        <View>{scholarships.map((b) => aid(b.key, b.name, pick(b.amount), b.url))}{open.map((a) => aid(a.key, a.name, a.amount ? pick(a.amount) : '', a.url))}</View>
      </View>
      {locals.length ? (
        <View style={p.section}>
          <T v="h2">Aides de l’État</T>
          <T c={color.encreDouce}>Surtout pour les citoyens et ceux qui vivent déjà sur place.</T>
          <View>{locals.map((a) => aid(a.key, a.name, a.amount ? pick(a.amount) : '', a.url))}</View>
        </View>
      ) : null}
      {wide ? null : <View style={p.section}>{visa}</View>}
      <T v="petit" c={color.encreDouce} style={p.section}>{t`Relu le ${formatDay(CHECKED)}. En cas de différence, le site officiel fait foi.`}</T>
    </Page>
  );
}
const p = StyleSheet.create({ side: { gap: 12, marginBottom: 10 }, head: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingTop: 8 }, flag: { fontSize: 36, lineHeight: 46 }, section: { marginTop: 28, gap: 8 } });
