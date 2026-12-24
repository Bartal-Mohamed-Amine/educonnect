import { t } from '@educonnect/core';
import type { Application, Opportunity } from '@educonnect/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { ExternalLink } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { api, useSession } from '@/lib/api';
import { countdown, daysUntil, formatDay } from '@/lib/format';
import { openUrl, useGuard } from '@/lib/hooks';
import { usePageTitle } from '@/lib/title';
import { SaveButton } from '@/ui/items';
import { Button, Failure, FormError, Loading, Mark, Page, T, s } from '@/ui/kit';
import { KIND_COLOR, color } from '@/ui/theme';

export default function OpportunityScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const client = useQueryClient();
  const guard = useGuard();
  const userId = useSession((x) => x.user?.id);
  const q = useQuery({ queryKey: ['opportunity', id, userId], queryFn: () => api.get<Opportunity>(`/opportunities/${id}`) });
  const start = useMutation({
    mutationFn: () => api.post<Application>('/me/applications', { opportunityId: id }),
    onSuccess: (a) => { void client.invalidateQueries({ queryKey: ['applications'] }); void client.invalidateQueries({ queryKey: ['opportunity', id] }); router.push(`/demarche/${a.id}`); },
  });
  usePageTitle(q.data?.title);
  if (q.isPending) return <Loading />;
  if (q.isError) return <Page><Failure error={q.error} retry={() => void q.refetch()} /></Page>;
  const o = q.data;
  const track = o.kind === 'aide';
  return (
    <Page footer={
      <>
        <FormError error={start.error} />
        {track ? <Button busy={start.isPending} label={o.applicationId ? 'Reprendre ma démarche' : 'Commencer cette démarche'} onPress={() => guard(() => (o.applicationId ? router.push(`/demarche/${o.applicationId}`) : start.mutate()))} /> : null}
        <Button kind={track ? 'contour' : 'plein'} icon={ExternalLink} label={track ? 'Ouvrir le site officiel' : t`Aller sur le site de ${o.provider}`} onPress={() => void openUrl(o.url)} />
      </>
    }>
      <Stack.Screen options={{ headerRight: () => <SaveButton type="opportunities" item={o} /> }} />
      <View style={f.head}>
        <T v="h1">{o.title}</T><T c={color.encreDouce}>{o.provider}</T>
        {o.amountLabel ? <Mark v="h2" tone={KIND_COLOR[o.kind]}>{o.amountLabel}</Mark> : null}
        <T style={f.summary}>{o.summary}</T>
      </View>
      {o.deadline || o.deadlineNote ? (
        <View style={f.date}>
          {o.deadline ? <T v="h3" c={daysUntil(o.deadline) <= 14 ? color.alerte : color.encre}>{formatDay(o.deadline)}, {countdown(o.deadline).toLowerCase()}</T> : <T v="h3">Quand la demander</T>}
          {o.deadlineNote ? <T>{o.deadlineNote}</T> : null}
        </View>
      ) : null}
      {o.steps.length ? (
        <View style={f.section}><T v="h2">Comment faire</T>{o.steps.map((x, i) => <View key={x} style={f.step}><T v="h3" c={color.tableau} style={f.number}>{i + 1}</T><T style={s.flex}>{x}</T></View>)}</View>
      ) : null}
      {o.documents.length ? <View style={f.section}><T v="h2">À préparer</T>{o.documents.map((x) => <View key={x} style={f.doc}><View style={f.tick} /><T style={s.flex}>{x}</T></View>)}</View> : null}
      {o.body ? <View style={f.section}><T v="h2">Bon à savoir</T>{o.body.split('\n\n').map((x) => <T key={x}>{x}</T>)}</View> : null}
      <T v="petit" c={color.encreDouce} style={f.section}>{t`Relu le ${formatDay(o.verifiedOn)}. En cas de différence, le site officiel fait foi.`}</T>
    </Page>
  );
}
const f = StyleSheet.create({
  head: { gap: 8, paddingTop: 8 }, summary: { marginTop: 8 }, date: { marginTop: 24, padding: 16, gap: 4, borderRadius: 12, backgroundColor: color.marge },
  section: { marginTop: 32, gap: 12 }, step: { flexDirection: 'row', gap: 12 }, number: { width: 20, lineHeight: 24 }, doc: { flexDirection: 'row', gap: 12 }, tick: { width: 16, height: 16, marginTop: 4, borderRadius: 4, borderWidth: 1.5, borderColor: color.tableau },
});
