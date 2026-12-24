import { countryName, flag, searchCountries } from '@educonnect/core';
import { Check } from 'lucide-react-native';
import { useMemo, useState } from 'react';
import { FlatList, Pressable, StyleSheet, View } from 'react-native';
import { suggestedCountry } from '@/lib/settings';
import { Empty, T, s, useWide } from './kit';
import { Search } from './search';
import { GUTTER, MAX_WIDTH, SITE_WIDTH, color } from './theme';

export function CountryList({ value, onPick, header, first }: { value: string | null; /** Pays proposés en tête. */ first?: string[]; onPick: (code: string) => void; header?: React.ReactElement }) {
  const [q, setQ] = useState('');
  const wide = useWide();
  const list = useMemo(() => searchCountries(q, [value, ...(first ?? [suggestedCountry])].filter((x, i, a): x is string => !!x && a.indexOf(x) === i)), [q, value, first]);
  return (
    <View style={s.page}>
      <View style={[c.top, wide && c.wide]}>{header}<Search value={q} onChange={setQ} label="Chercher un pays" /></View>
      <FlatList key={wide ? 3 : 1} numColumns={wide ? 3 : 1} columnWrapperStyle={wide ? { gap: 16 } : undefined} data={list} keyExtractor={(x) => x} keyboardShouldPersistTaps="handled" initialNumToRender={16} contentContainerStyle={[c.list, wide && c.wide]}
        ListEmptyComponent={<Empty title="Aucun pays trouvé" body="Essayez son nom en anglais." />}
        renderItem={({ item }) => (
          <Pressable accessibilityRole="radio" accessibilityState={{ checked: item === value }} accessibilityLabel={countryName(item)} onPress={() => onPick(item)} style={({ pressed }) => [c.row, wide && c.cell, (pressed || item === value) && c.on]}>
            <T raw style={c.flag}>{flag(item)}</T><T raw v="fort" style={s.flex}>{countryName(item)}</T>{item === value ? <Check size={20} color={color.encre} /> : null}
          </Pressable>
        )} />
    </View>
  );
}
const c = StyleSheet.create({
  top: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', gap: 16, paddingBottom: 10 }, list: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: GUTTER, paddingBottom: 60 },
  wide: { maxWidth: SITE_WIDTH + GUTTER * 2 }, cell: { width: '32%' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 54, paddingHorizontal: 10, borderRadius: 10, borderBottomWidth: 1, borderBottomColor: color.ligne }, on: { backgroundColor: color.jaune }, flag: { fontSize: 24, lineHeight: 32 },
});
