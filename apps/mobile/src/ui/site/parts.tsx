import { tr } from '@educonnect/core';
import { Link, type Href } from 'expo-router';
import { useState, type ReactNode } from 'react';
import { Pressable, StyleSheet, View, type StyleProp, type TextStyle, type ViewStyle } from 'react-native';
import { T } from '../kit';
import { GUTTER, SITE_WIDTH, color, font } from '../theme';

/** Un vrai lien : clic droit, nouvel onglet et clavier fonctionnent comme sur tout site. */
export function A({ href, children, style, hover, label, current }: { href: Href; children: ReactNode; style?: StyleProp<ViewStyle>; hover?: ViewStyle; label?: string; current?: boolean }) {
  // Link ne transmet pas un style donné par une fonction : le survol passe par un état.
  const [over, setOver] = useState(false);
  return (
    <Link href={href} asChild>
      <Pressable aria-label={label} aria-current={current ? 'page' : undefined} onHoverIn={() => setOver(true)} onHoverOut={() => setOver(false)} style={StyleSheet.flatten([style, over && (hover ?? w.hover)])}>{children}</Pressable>
    </Link>
  );
}
export function TextLink({ href, label, c = color.tableau }: { href: Href; label: string; c?: string }) {
  return <A href={href} hover={{ opacity: 0.7 }} style={w.textLink}><T v="fort" c={c} style={w.underline}>{label}</T></A>;
}
export const Wrap = ({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) => <View style={[w.wrap, style]}>{children}</View>;

export interface Choice { value: string; label: string }
/** Un blanc à remplir, surligné. Un vrai <select> transparent le recouvre : clavier, recherche et lecteur d'écran d'origine. */
export function Blank({ label, value, options, onChange, size = 34 }: { label: string; value: string; options: Choice[]; onChange: (v: string) => void; size?: number }) {
  const [focus, setFocus] = useState(false);
  const text: TextStyle = { fontSize: size, lineHeight: size * 1.25, letterSpacing: -0.6 };
  return (
    <View style={w.line}>
      <T v="h1" c={color.papier} style={text}>{label}</T>
      <View style={[w.blank, focus && w.focus]}>
        <T raw v="h1" numberOfLines={1} style={text}>{options.find((o) => o.value === value)?.label ?? ''}</T>
        <View style={w.caret} />
        <select aria-label={tr(label)} value={value} onChange={(e) => onChange(e.target.value)} onFocus={() => setFocus(true)} onBlur={() => setFocus(false)}
          style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', opacity: 0, cursor: 'pointer', fontSize: 16, fontFamily: font.texte }}>
          {options.map((o) => <option key={o.value} value={o.value}>{o.label}</option>)}
        </select>
      </View>
    </View>
  );
}
const w = StyleSheet.create({
  hover: { backgroundColor: color.marge }, textLink: { alignSelf: 'flex-start', paddingVertical: 6 }, underline: { textDecorationLine: 'underline' },
  wrap: { width: '100%', maxWidth: SITE_WIDTH + GUTTER * 2, alignSelf: 'center', paddingHorizontal: GUTTER },
  line: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', columnGap: 14, rowGap: 4 },
  blank: { flexDirection: 'row', alignItems: 'center', gap: 12, maxWidth: '100%', backgroundColor: color.jaune, paddingHorizontal: 12, paddingVertical: 2, borderTopLeftRadius: 3, borderTopRightRadius: 9, borderBottomRightRadius: 3, borderBottomLeftRadius: 7 },
  focus: { boxShadow: `0 0 0 3px ${color.tableau}, 0 0 0 6px ${color.papier}` },
  caret: { width: 0, height: 0, borderLeftWidth: 7, borderRightWidth: 7, borderTopWidth: 9, borderLeftColor: 'transparent', borderRightColor: 'transparent', borderTopColor: color.encre },
});
