import { countryName, flag, t } from '@educonnect/core';
import { useRouter } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { useSettings } from '@/lib/settings';
import { LinkText, useWide } from './kit';
import { GUTTER } from './theme';

/** Rappelle quel pays filtre la liste, et permet d'en changer. */
export function CountryBar() {
  const router = useRouter();
  const country = useSettings((x) => x.country);
  const wide = useWide();
  return <View style={wide ? null : b.bar}><LinkText label={country ? t`${flag(country)} ${countryName(country)} et monde entier` : 'Monde entier. Ajouter mon pays'} onPress={() => router.push('/pays')} /></View>;
}
const b = StyleSheet.create({ bar: { paddingHorizontal: GUTTER, paddingTop: 10 } });
