import { DESTINATIONS, countryName, flag, pick } from '@educonnect/core';
import { StyleSheet, View } from 'react-native';
import { T } from '../kit';
import { color } from '../theme';
import { A } from './parts';

/** Comparer se fait en lisant une colonne de haut en bas, pas en ouvrant dix-huit fiches. */
export function Compare({ codes }: { codes: string[] }) {
  return (
    <View role="table" style={c.table}>
      <View role="row" style={[c.row, c.head]}>
        {['Pays', 'Argent à prouver pour le visa', 'Travailler pendant les études', 'Rester après le diplôme'].map((x, i) => <View key={x} role="columnheader" style={CELL[i]}><T v="petitFort" c={color.encreDouce}>{x}</T></View>)}
      </View>
      {codes.map((code) => {
        const x = DESTINATIONS[code]!;
        return (
          <A key={code} href={`/destination/${code}`} style={c.row}>
            <View role="cell" style={[c.country, c.name]}><T raw style={c.flag}>{flag(code)}</T><T raw v="h3" style={c.shrink}>{countryName(code)}</T></View>
            <View role="cell" style={c.money}><T raw v="fort" style={c.figure}>{pick(x.funds)}</T></View>
            <View role="cell" style={c.text}><T raw v="petit">{pick(x.work)}</T></View>
            <View role="cell" style={c.text}><T raw v="petit">{pick(x.after)}</T></View>
          </A>
        );
      })}
    </View>
  );
}
const c = StyleSheet.create({
  table: { width: '100%' }, row: { flexDirection: 'row', alignItems: 'center', gap: 28, minHeight: 68, paddingVertical: 12, paddingHorizontal: 12, marginHorizontal: -12, borderBottomWidth: 1, borderBottomColor: color.ligne },
  head: { minHeight: 40, paddingVertical: 6, borderBottomWidth: 2, borderBottomColor: color.encre },
  country: { flex: 1.15 }, name: { flexDirection: 'row', alignItems: 'center', gap: 14 }, shrink: { flexShrink: 1 }, money: { flex: 1.1 }, text: { flex: 1.7 },
  flag: { fontSize: 26, lineHeight: 34 }, figure: { fontVariant: ['tabular-nums'] },
});
const CELL = [c.country, c.money, c.text, c.text];
