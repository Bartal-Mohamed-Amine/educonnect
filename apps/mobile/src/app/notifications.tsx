import type { Notification, Page as Paged } from '@educonnect/core';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { CalendarClock, Info, MessageCircle, Send } from 'lucide-react-native';
import { useEffect } from 'react';
import { api, useSession } from '@/lib/api';
import { ago } from '@/lib/format';
import { Empty, Failure, Loading, NeedAccount, Page, Row, T } from '@/ui/kit';
import { color } from '@/ui/theme';

const ICON = { deadline: CalendarClock, comment: MessageCircle, message: Send, system: Info };
export default function Notifications() {
  const router = useRouter();
  const client = useQueryClient();
  const userId = useSession((x) => x.user?.id);
  const q = useQuery({ queryKey: ['notifications', userId], queryFn: () => api.get<Paged<Notification>>('/me/notifications?limit=50'), enabled: !!userId, staleTime: 0 });
  const unread = q.data?.items.some((n) => !n.readAt);
  // Les nouvelles restent signalées à l'écran ; seul le compteur retombe à zéro.
  useEffect(() => { if (unread) void api.post('/me/notifications/read').then(() => client.invalidateQueries({ queryKey: ['badges'] })).catch(() => undefined); }, [unread, client]);
  if (!userId) return <Page><NeedAccount why="Les rappels de dates limites sont liés à votre compte." /></Page>;
  if (q.isPending) return <Loading />;
  if (q.isError) return <Page><Failure error={q.error} retry={() => void q.refetch()} /></Page>;
  if (!q.data.items.length) return <Page><Empty title="Aucune notification" body="Enregistrez une aide ou commencez une démarche : vous serez prévenu 14 jours et 3 jours avant la date limite." action="Voir les aides" onPress={() => router.push('/aides')} /></Page>;
  return <Page>{q.data.items.map((n) => <Row key={n.id} icon={ICON[n.type]} title={n.title} detail={n.body} right={<T v={n.readAt ? 'petit' : 'petitFort'} c={n.readAt ? color.encreDouce : color.tableau}>{ago(n.createdAt)}</T>} onPress={n.link ? () => router.push(n.link as never) : undefined} />)}</Page>;
}
