import { LANGS, LANG_NAME } from '@educonnect/core';
import { Pressable, StyleSheet, View } from 'react-native';
import { updateSettings, useSettings } from '@/lib/settings';
import { T } from '../kit';
import { Logo } from '../logo';
import { color } from '../theme';
import { A, Wrap } from './parts';

const COLUMNS = [
  { title: 'Trouver', links: [['/simulateur', 'Trouver mes aides'], ['/aides', 'Aides et ressources'], ['/aides?type=cours', 'Cours et logiciels'], ['/bons-plans', 'Bons plans'], ['/destinations', 'Étudier à l’étranger']] },
  { title: 'Aide', links: [['/forum', 'Forum'], ['/info/faq', 'Questions fréquentes'], ['/info/a-propos', 'À propos'], ['/info/confidentialite', 'Confidentialité'], ['/info/conditions', 'Conditions d’utilisation']] },
] as const;

export function SiteFooter() {
  const lang = useSettings((x) => x.lang);
  return (
    <View role="contentinfo" style={f.foot}>
      <Wrap style={f.in}>
        <View style={f.about}>
          <View style={f.brand}><Logo size={28} /><T raw v="h2" c={color.papier}>EduConnect</T></View>
          <T c={color.menthe}>Gratuit et indépendant. EduConnect n’est le service d’aucun État.</T>
        </View>
        {COLUMNS.map((x) => (
          <View key={x.title} style={f.column}><T v="fort" c={color.papier}>{x.title}</T>
            {x.links.map(([href, label]) => <A key={href} href={href} hover={{ opacity: 0.7 }} style={f.link}><T c={color.menthe}>{label}</T></A>)}
          </View>
        ))}
        <View style={f.column}><T v="fort" c={color.papier}>Langue</T>
          {LANGS.map((l) => <Pressable key={l} accessibilityRole="button" aria-pressed={l === lang} onPress={() => updateSettings({ lang: l })} style={f.link}><T raw v={l === lang ? 'fort' : 'texte'} c={l === lang ? color.jaune : color.menthe}>{LANG_NAME[l]}</T></Pressable>)}
        </View>
      </Wrap>
    </View>
  );
}
const f = StyleSheet.create({
  foot: { backgroundColor: color.tableauFonce, marginTop: 96, paddingVertical: 56 }, in: { flexDirection: 'row', gap: 48 }, about: { flex: 1.6, gap: 14, maxWidth: 340 }, brand: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  column: { flex: 1, gap: 4 }, link: { alignSelf: 'flex-start', paddingVertical: 4 },
});
