import { DESTINATION_CODES, countryName, tr } from '@educonnect/core';
import { useRouter } from 'expo-router';
import { ScrollView, StyleSheet, View } from 'react-native';
import { usePageTitle } from '@/lib/title';
import { DestinationCard } from '@/ui/destination';
import { Button, T, s, useWide } from '@/ui/kit';
import { Compare } from '@/ui/site/compare';
import { SiteFooter } from '@/ui/site/footer';
import { GUTTER, SITE_WIDTH, color } from '@/ui/theme';

export default function Destinations() {
  const router = useRouter();
  const wide = useWide();
  usePageTitle(tr('Étudier à l’étranger'));
  const list = [...DESTINATION_CODES].sort((a, b) => countryName(a).localeCompare(countryName(b)));
  return (
    <ScrollView style={s.page}><View style={[s.column, s.site, wide && p.wide, p.page]}>
      <T v="h1">Où partir étudier ?</T>
      {wide ? <T c={color.encreDouce} style={p.intro}>Ce qu’il faut avoir sur son compte, le travail autorisé et le temps pour rester ensuite. Ouvrez un pays pour ses frais et ses bourses.</T> : <T c={color.encreDouce} style={p.intro}>Sous chaque pays, l’argent à prouver pour obtenir le visa. Touchez un pays pour voir les frais, le travail autorisé et les aides ouvertes aux étrangers.</T>}
      {wide ? <View style={p.table}><Compare codes={list} /></View> : <View style={p.grid}>{list.map((c) => <DestinationCard key={c} code={c} />)}</View>}
      <View style={p.end}><T v="h2">Quelles bourses pour vous ?</T><T>Répondez à quelques questions : nous comparons votre nationalité, votre âge et votre niveau aux bourses internationales.</T><Button label="Trouver mes aides" onPress={() => router.push('/simulateur')} style={p.button} /></View>
    </View>{wide ? <SiteFooter /> : null}</ScrollView>
  );
}
const p = StyleSheet.create({
  page: { paddingHorizontal: GUTTER, paddingTop: 12, paddingBottom: 60, gap: 8 }, wide: { maxWidth: SITE_WIDTH + GUTTER * 2 }, table: { marginTop: 24 }, intro: { maxWidth: 640 }, grid: { flexDirection: 'row', flexWrap: 'wrap', gap: 12, marginTop: 16 },
  end: { marginTop: 36, gap: 10, padding: 20, borderRadius: 16, backgroundColor: color.marge }, button: { alignSelf: 'flex-start', marginTop: 6 },
});
