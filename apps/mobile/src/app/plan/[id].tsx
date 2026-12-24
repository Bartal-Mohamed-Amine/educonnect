import { t } from '@educonnect/core';
import type { Deal } from '@educonnect/core';
import { useQuery } from '@tanstack/react-query';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { ExternalLink, MapPin, Share2 } from 'lucide-react-native';
import { Share, StyleSheet, View } from 'react-native';
import { api, useSession } from '@/lib/api';
import { formatDay, formatPrice } from '@/lib/format';
import { openUrl } from '@/lib/hooks';
import { SaveButton } from '@/ui/items';
import { Button, Failure, IconButton, Loading, Mark, Page, T } from '@/ui/kit';
import { color } from '@/ui/theme';

export default function DealScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const userId = useSession((x) => x.user?.id);
  const q = useQuery({ queryKey: ['deal', id, userId], queryFn: () => api.get<Deal>(`/deals/${id}`) });
  if (q.isPending) return <Loading />;
  if (q.isError) return <Page><Failure error={q.error} retry={() => void q.refetch()} /></Page>;
  const d = q.data;
  return (
    <Page footer={<>{d.category === 'repas' ? <Button icon={MapPin} label="Trouver un resto U’" onPress={() => router.push('/resto-u')} /> : null}<Button kind={d.category === 'repas' ? 'contour' : 'plein'} icon={ExternalLink} label="Voir l’offre" onPress={() => void openUrl(d.url)} /></>}>
      <Stack.Screen options={{ headerRight: () => <View style={{ flexDirection: 'row' }}><IconButton icon={Share2} label="Partager" onPress={() => void Share.share({ message: `${d.title}, ${d.offerLabel} : ${d.url}` }).catch(() => undefined)} /><SaveButton type="deals" item={d} /></View> }} />
      <View style={p.head}>
        <Mark v="geant">{d.offerLabel}</Mark><T v="h1">{d.title}</T><T c={color.encreDouce}>{d.company}</T>
        {d.priceCents !== null && d.regularPriceCents !== null ? <T v="fort">{t`${formatPrice(d.priceCents)} au lieu de ${formatPrice(d.regularPriceCents)}`}</T> : null}
        <T style={{ marginTop: 8 }}>{d.summary}</T>
      </View>
      {d.conditions.length ? <View style={p.section}><T v="h2">Conditions</T>{d.conditions.map((c) => <T key={c}>{c}</T>)}</View> : null}
      {d.validUntil ? <View style={p.section}><T v="fort">{t`Valable jusqu’au ${formatDay(d.validUntil)}`}</T></View> : null}
      <T v="petit" c={color.encreDouce} style={p.section}>{t`Relu le ${formatDay(d.verifiedOn)}. Les prix peuvent changer. EduConnect ne touche rien sur ces offres.`}</T>
    </Page>
  );
}
const p = StyleSheet.create({ head: { gap: 10, paddingTop: 8 }, section: { marginTop: 28, gap: 8 } });
