import { tr } from '@educonnect/core';
import { REPORT_LABEL, t, type Report } from '@educonnect/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack } from 'expo-router';
import { StyleSheet, View } from 'react-native';
import { api } from '@/lib/api';
import { confirmAction } from '@/lib/hooks';
import { Button, Empty, Failure, FormError, Loading, Mark, Page, T } from '@/ui/kit';
import { color } from '@/ui/theme';

export default function Reports() {
  const client = useQueryClient();
  const q = useQuery({ queryKey: ['reports'], queryFn: () => api.get<Report[]>('/admin/reports') });
  const m = useMutation({ mutationFn: (x: { id: string; action: 'conserver' | 'retirer' | 'suspendre' }) => api.post(`/admin/reports/${x.id}/resolve`, { action: x.action }), onSuccess: () => Promise.all([client.invalidateQueries({ queryKey: ['reports'] }), client.invalidateQueries({ queryKey: ['posts'] })]) });
  const title = <Stack.Screen options={{ title: tr('Signalements') }} />;
  if (q.isPending) return <>{title}<Loading /></>;
  if (q.isError) return <Page>{title}<Failure error={q.error} retry={() => void q.refetch()} /></Page>;
  return (
    <Page onRefresh={() => void q.refetch()} refreshing={q.isRefetching}>
      {title}<FormError error={m.error} />
      {q.data.length ? q.data.map((r) => (
        <View key={r.id} style={x.item}>
          <Mark tone={color.rose}>{t`${tr(REPORT_LABEL[r.reason])}, signalements : ${r.count}`}</Mark>
          <T v="fort">{r.authorName}</T><T raw>{r.preview}</T>{r.details ? <T v="petit" c={color.encreDouce}>{r.details}</T> : null}
          <View style={x.actions}>
            <Button kind="contour" label="Conserver" onPress={() => m.mutate({ id: r.id, action: 'conserver' })} />
            {r.targetType === 'user' ? null : <Button label="Retirer" onPress={() => m.mutate({ id: r.id, action: 'retirer' })} />}
            <Button kind="danger" label="Suspendre" onPress={() => confirmAction(t`Suspendre ${r.authorName} ?`, 'Le compte sera déconnecté et ses messages masqués.', 'Suspendre', () => m.mutate({ id: r.id, action: 'suspendre' }))} />
          </View>
        </View>
      )) : <Empty title="Rien à modérer" body="Les nouveaux signalements apparaîtront ici." />}
    </Page>
  );
}
const x = StyleSheet.create({ item: { gap: 8, paddingVertical: 20, borderBottomWidth: 1, borderBottomColor: color.ligne }, actions: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginTop: 6 } });
