import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { updateSettings, useSettings } from '@/lib/settings';
import { CountryList } from '@/ui/country';
import { T } from '@/ui/kit';
import { GUTTER, color } from '@/ui/theme';

export default function CountryScreen() {
  const router = useRouter();
  const country = useSettings((x) => x.country);
  return <CountryList value={country} onPick={(code) => { updateSettings({ country: code }); if (router.canGoBack()) router.back(); else router.replace('/'); }}
    header={<View style={p.head}><T v="h1">Où étudiez-vous ?</T><T c={color.encreDouce}>Ou le pays où vous voulez étudier. Il décide des aides et des bons plans affichés.</T></View>} />;
}
const p = StyleSheet.create({ head: { paddingHorizontal: GUTTER, gap: 6, paddingTop: 8 } });
