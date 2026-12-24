import type { EligibilityReport } from '@educonnect/core';
import { money, t } from '@educonnect/core';
import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import { Mark, T, useWide } from './kit';
import { GUTTER, MAX_WIDTH, SITE_WIDTH, color } from './theme';

/** Le tableau vert : un seul par écran, réservé à ce que l'étudiant peut toucher. */
export function Board({ children, top = 0 }: { children: ReactNode; top?: number }) {
  const wide = useWide();
  return <View style={[b.board, { paddingTop: top + 20 }]}><View style={[b.in, wide && { maxWidth: SITE_WIDTH + GUTTER * 2, paddingVertical: 24 }]}>{children}</View></View>;
}
export function Amount({ report }: { report: EligibilityReport }) {
  const { min, max } = report.total;
  const n = report.toCheck;
  if (!max) {
    return (
      <View style={b.amount}>
        <T v="fort" c={color.papier}>D’après vos réponses</T>
        <Mark v="geant">{n === 1 ? t`1 piste` : t`${n} pistes`}</Mark>
        <T v="fort" c={color.papier}>à vérifier, avec les démarches et les dates</T>
      </View>
    );
  }
  const m = (value: number) => money(value, report.currency);
  return (
    <View style={b.amount}>
      <T v="fort" c={color.papier}>Vous pourriez toucher</T>
      <Mark v="geant">{min === max ? m(max) : t`${m(min)} à ${m(max)}`}</Mark>
      <T v="fort" c={color.papier}>{n === 0 ? 'sur l’année' : n === 1 ? 'sur l’année, plus 1 aide à vérifier' : t`sur l’année, plus ${n} aides à vérifier`}</T>
    </View>
  );
}
const b = StyleSheet.create({
  board: { backgroundColor: color.tableau, paddingBottom: 26 },
  in: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: GUTTER, gap: 18 }, amount: { gap: 8 },
});
