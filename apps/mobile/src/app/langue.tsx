import { LANGS, LANG_NAME } from '@educonnect/core';
import { useRouter } from 'expo-router';
import { Check } from 'lucide-react-native';
import { View } from 'react-native';
import { updateSettings, useSettings } from '@/lib/settings';
import { Page, Row } from '@/ui/kit';
import { color } from '@/ui/theme';

export default function LanguageScreen() {
  const router = useRouter();
  const lang = useSettings((x) => x.lang);
  return (
    <Page>{LANGS.map((l) => (
      <Row key={l} title={LANG_NAME[l]} right={l === lang ? <Check size={20} color={color.tableau} /> : <View />}
        onPress={() => { if (router.canGoBack()) router.back(); else router.replace('/'); updateSettings({ lang: l }); }} />
    ))}</Page>
  );
}
