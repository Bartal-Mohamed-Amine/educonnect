import { t, APPLICATION_STATUSES, STATUS_LABEL, type Application } from '@educonnect/core';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { api, useSession } from '@/lib/api';
import { Deadline } from '@/ui/items';
import { Empty, Failure, Loading, NeedAccount, Page, Row, T } from '@/ui/kit';

export default function Applications() {
  const router = useRouter();
  const userId = useSession((x) => x.user?.id);
  const q = useQuery({ queryKey: ['applications', userId], queryFn: () => api.get<Application[]>('/me/applications'), enabled: !!userId });
  if (!userId) return <Page><NeedAccount why="Vos démarches et vos rappels sont liés à votre compte." /></Page>;
  if (q.isPending) return <Loading />;
  if (q.isError) return <Page><Failure error={q.error} retry={() => void q.refetch()} /></Page>;
  if (!q.data.length) return <Page><Empty title="Aucune démarche en cours" body="Ouvrez une aide et touchez « Commencer cette démarche ». Vous aurez la liste des papiers et un rappel avant la date limite." action="Voir les aides" onPress={() => router.push('/aides')} /></Page>;
  return (
    <Page onRefresh={() => void q.refetch()} refreshing={q.isRefetching}>
      {APPLICATION_STATUSES.map((status) => {
        const list = q.data.filter((a) => a.status === status);
        return list.length ? (
          <View key={status} style={{ marginTop: 20 }}><T v="h2">{STATUS_LABEL[status]}</T>
            {list.map((a) => {
              const done = a.documents.filter((x) => x.done).length;
              return <Row key={a.id} title={a.opportunity.title} detail={status === 'a_faire' && a.documents.length ? t`${done} sur ${a.documents.length} documents` : a.opportunity.provider} right={status === 'a_faire' && a.dueOn ? <Deadline date={a.dueOn} /> : undefined} onPress={() => router.push(`/demarche/${a.id}`)} />;
            })}
          </View>
        ) : null;
      })}
    </Page>
  );
}
