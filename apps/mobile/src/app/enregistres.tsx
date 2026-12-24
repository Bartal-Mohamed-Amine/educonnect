import type { Deal, Opportunity } from '@educonnect/core';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { View } from 'react-native';
import { api, useSession } from '@/lib/api';
import { DealItem, OpportunityItem } from '@/ui/items';
import { Empty, Failure, Loading, NeedAccount, Page } from '@/ui/kit';

export default function Saved() {
  const router = useRouter();
  const userId = useSession((x) => x.user?.id);
  const q = useQuery({ queryKey: ['saved', userId], queryFn: () => api.get<{ opportunities: Opportunity[]; deals: Deal[] }>('/saved'), enabled: !!userId });
  if (!userId) return <Page><NeedAccount why="Vos enregistrements vous suivent d’un téléphone à l’autre." /></Page>;
  if (q.isPending) return <Loading />;
  if (q.isError) return <Page><Failure error={q.error} retry={() => void q.refetch()} /></Page>;
  if (!q.data.opportunities.length && !q.data.deals.length) return <Page><Empty title="Rien d’enregistré" body="Touchez le marque-page d’une fiche pour la retrouver ici, avec un rappel avant sa clôture." action="Voir les aides" onPress={() => router.push('/aides')} /></Page>;
  return <Page padded={false} onRefresh={() => void q.refetch()} refreshing={q.isRefetching}><View>{q.data.opportunities.map((o) => <OpportunityItem key={o.id} item={o} showKind />)}{q.data.deals.map((d) => <DealItem key={d.id} item={d} />)}</View></Page>;
}
