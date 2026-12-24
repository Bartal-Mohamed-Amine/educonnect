import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Chips, T } from '../kit';
import { SITE_WIDTH, GUTTER, color } from '../theme';

/** Largeur de la colonne de filtres, réservée à gauche de la liste. */
export const SIDE = 280;
export const sided = { width: '100%', maxWidth: SITE_WIDTH + GUTTER * 2, alignSelf: 'center', paddingEnd: GUTTER, paddingStart: GUTTER + SIDE } as const;

/** Les mêmes choix que les puces du téléphone, tous visibles d'un coup. */
export function SideFilters<K extends string>({ options, value, onChange, children }: Parameters<typeof Chips<K>>[0] & { children?: ReactNode }) {
  return (
    <View style={f.side}>
      <View accessibilityRole="tablist" style={f.list}>{options.map((o) => {
        const on = o.key === value;
        return (
          <Pressable key={o.key} accessibilityRole="tab" accessibilityState={{ selected: on }} onPress={() => onChange(o.key)} style={(state) => [f.item, on ? { backgroundColor: o.tone ?? color.jaune } : (state as { hovered?: boolean }).hovered && f.over]}>
            <T v={on ? 'fort' : 'texte'}>{o.label}</T>
          </Pressable>
        );
      })}</View>
      {children}
    </View>
  );
}
const f = StyleSheet.create({
  side: { position: 'absolute', top: 48, start: GUTTER, width: SIDE - 56, gap: 20 }, list: { gap: 2, marginHorizontal: -12 },
  item: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 8 }, over: { backgroundColor: color.marge },
});
