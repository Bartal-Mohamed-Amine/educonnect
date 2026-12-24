import { isRtl, tr } from '@educonnect/core';
import { ArrowLeft, ArrowRight } from 'lucide-react-native';
import { useRouter } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { T } from '../kit';
import { color } from '../theme';
import { Wrap } from './parts';

/** Remplace la barre de titre du téléphone par un retour aligné sur la page. */
export function SiteBack({ title, right }: { title?: string; right?: ReactNode }) {
  const router = useRouter();
  const Icon = isRtl() ? ArrowRight : ArrowLeft;
  return (
    <View style={b.bar}><Wrap style={b.in}>
      <Pressable accessibilityRole="button" onPress={() => (router.canGoBack() ? router.back() : router.replace('/'))} style={(state) => [b.back, (state as { hovered?: boolean }).hovered && b.over]}>
        <Icon size={20} color={color.tableau} /><T raw v="fort" c={color.tableau}>{title || tr('Retour')}</T>
      </Pressable>
      {right}
    </Wrap></View>
  );
}
const b = StyleSheet.create({ bar: { backgroundColor: color.papier, paddingTop: 20 }, in: { minHeight: 48, flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }, back: { flexDirection: 'row', alignItems: 'center', gap: 10, minHeight: 44, paddingHorizontal: 10, marginHorizontal: -10, borderRadius: 8 }, over: { backgroundColor: color.marge } });
