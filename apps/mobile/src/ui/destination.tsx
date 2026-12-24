import { DESTINATIONS, countryName, flag, pick } from '@educonnect/core';
import { useRouter } from 'expo-router';
import { Briefcase, GraduationCap, Hourglass, type LucideIcon, Wallet } from 'lucide-react-native';
import { Pressable, StyleSheet, View } from 'react-native';
import { Mark, T, s } from './kit';
import { color } from './theme';

function Fact({ icon: Icon, title, children }: { icon: LucideIcon; title: string; children: React.ReactNode }) {
  return <View style={d.fact}><Icon size={22} color={color.tableau} /><View style={d.text}><T v="fort">{title}</T>{children}</View></View>;
}
/** L'essentiel avant de choisir un pays. `short` : seulement l'argent et le travail. */
export function Facts({ code, short }: { code: string; short?: boolean }) {
  const x = DESTINATIONS[code];
  if (!x) return null;
  return (
    <View>
      <Fact icon={Wallet} title="Argent à prouver pour le visa"><Mark>{pick(x.funds)}</Mark><T c={color.encreDouce}>{pick(x.fundsNote)}</T></Fact>
      <Fact icon={GraduationCap} title="Frais de scolarité"><T>{pick(x.tuition)}</T></Fact>
      <Fact icon={Briefcase} title="Travailler pendant les études"><T>{pick(x.work)}</T></Fact>
      {short ? null : <Fact icon={Hourglass} title="Rester après le diplôme"><T>{pick(x.after)}</T></Fact>}
    </View>
  );
}
export function DestinationCard({ code }: { code: string }) {
  const router = useRouter();
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push(`/destination/${code}`)} style={({ pressed }) => [d.card, pressed && s.pressed]}>
      <T raw style={d.flag}>{flag(code)}</T>
      <T raw v="h3">{countryName(code)}</T>
      <T raw v="petit" c={color.encreDouce}>{pick(DESTINATIONS[code]!.funds)}</T>
    </Pressable>
  );
}
const d = StyleSheet.create({
  fact: { flexDirection: 'row', gap: 14, paddingVertical: 16, borderBottomWidth: 1, borderBottomColor: color.ligne }, text: { flex: 1, gap: 5 },
  card: { flexGrow: 1, flexBasis: 150, maxWidth: 360, minHeight: 116, gap: 3, padding: 14, borderRadius: 12, borderWidth: 1, borderColor: color.ligne }, flag: { fontSize: 28, lineHeight: 36 },
});
