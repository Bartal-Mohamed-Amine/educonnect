import type { Conversation } from '@educonnect/core';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { api, useSession } from '@/lib/api';
import { ago } from '@/lib/format';
import { Avatar, Empty, Failure, Loading, Mark, NeedAccount, Page, T, Verified, s } from '@/ui/kit';
import { color } from '@/ui/theme';

export default function Messages() {
  const router = useRouter();
  const userId = useSession((x) => x.user?.id);
  const q = useQuery({ queryKey: ['conversations', userId], queryFn: () => api.get<Conversation[]>('/community/conversations'), enabled: !!userId, refetchInterval: 15_000 });
  if (!userId) return <Page><NeedAccount why="Vos conversations sont privées et liées à votre compte." /></Page>;
  if (q.isPending) return <Loading />;
  if (q.isError) return <Page><Failure error={q.error} retry={() => void q.refetch()} /></Page>;
  if (!q.data.length) return <Page><Empty title="Aucune conversation" body="Dans le forum, ouvrez un message et touchez « Écrire à… » pour discuter en privé." action="Ouvrir le forum" onPress={() => router.push('/forum')} /></Page>;
  return (
    <Page>{q.data.map((c) => (
      <Pressable key={c.id} accessibilityRole="button" onPress={() => router.push(`/conversation/${c.id}`)} style={({ pressed }) => [m.row, pressed && s.pressed]}>
        <Avatar name={c.with.name} size={46} />
        <View style={s.flex}><View style={m.name}><T raw v="fort">{c.with.name}</T>{c.with.studentVerified ? <Verified /> : null}</View><T raw v={c.unread ? 'fort' : 'texte'} numberOfLines={1} c={c.unread ? color.encre : color.encreDouce}>{c.lastMessage}</T></View>
        <View style={m.end}><T v="petit" c={color.encreDouce}>{ago(c.lastAt)}</T>{c.unread ? <Mark style={{ alignSelf: 'flex-end' }}>{String(c.unread)}</Mark> : null}</View>
      </Pressable>
    ))}</Page>
  );
}
const m = StyleSheet.create({ row: { flexDirection: 'row', gap: 14, alignItems: 'center', paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: color.ligne }, name: { flexDirection: 'row', gap: 5, alignItems: 'center' }, end: { alignItems: 'flex-end', gap: 4 } });
