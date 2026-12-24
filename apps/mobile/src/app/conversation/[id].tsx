import { tr, type Author, type Message } from '@educonnect/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, useLocalSearchParams, useRouter } from 'expo-router';
import { Flag, SendHorizontal } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { FlatList, KeyboardAvoidingView, Platform, StyleSheet, TextInput, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { api, useSession } from '@/lib/api';
import { formatHour } from '@/lib/format';
import { Failure, FormError, IconButton, Loading, Page, T, s } from '@/ui/kit';
import { GUTTER, MAX_WIDTH, color, font } from '@/ui/theme';

type Data = { with: Author; messages: Message[] };
export default function ConversationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const client = useQueryClient();
  const insets = useSafeAreaInsets();
  const userId = useSession((x) => x.user?.id);
  const [text, setText] = useState('');
  const key = ['conversation', id, userId];
  const q = useQuery({ queryKey: key, queryFn: () => api.get<Data>(`/community/conversations/${id}?limit=50`), refetchInterval: 4_000 });
  const newest = q.data?.messages[0]?.id;
  useEffect(() => { if (newest) { void client.invalidateQueries({ queryKey: ['badges'] }); void client.invalidateQueries({ queryKey: ['conversations'] }); } }, [newest, client]);
  const send = useMutation({
    mutationFn: (body: string) => api.post<Message>(`/community/conversations/${id}/messages`, { body }),
    onSuccess: (m) => { client.setQueryData<Data>(key, (d) => (d && !d.messages.some((x) => x.id === m.id) ? { ...d, messages: [m, ...d.messages] } : d)); },
    onError: (_e, body) => setText((t) => t || body),
  });
  if (q.isPending) return <Loading />;
  if (q.isError && !q.data) return <Page><Failure error={q.error} retry={() => void q.refetch()} /></Page>;
  const submit = () => { const body = text.trim(); if (body && !send.isPending) { setText(''); send.mutate(body); } };
  return (
    <KeyboardAvoidingView style={s.page} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={90}>
      <Stack.Screen options={{ title: q.data.with.name, headerRight: () => <IconButton icon={Flag} label="Signaler ce compte" c={color.encreDouce} onPress={() => router.push({ pathname: '/signaler', params: { targetType: 'user', targetId: q.data.with.id } })} /> }} />
      <FlatList inverted data={q.data.messages} keyExtractor={(m) => m.id} contentContainerStyle={v.list} keyboardShouldPersistTaps="handled"
        renderItem={({ item }) => <View style={[v.bubble, item.mine ? v.mine : v.theirs]}><T c={item.mine ? color.papier : color.encre} raw selectable>{item.body}</T><T v="petit" c={item.mine ? color.menthe : color.encreDouce} style={v.time}>{formatHour(item.createdAt)}</T></View>} />
      <View style={[v.bar, { paddingBottom: Math.max(insets.bottom, 12) }]}>
        <FormError error={send.error} />
        <View style={v.compose}>
          <TextInput style={v.input} value={text} onChangeText={setText} placeholder={tr('Votre message')} accessibilityLabel={tr('Votre message')} placeholderTextColor={color.encreDouce} multiline rows={1} maxLength={2000} />
          <IconButton icon={SendHorizontal} label="Envoyer" onPress={submit} />
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}
const v = StyleSheet.create({
  list: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', padding: GUTTER, gap: 8 }, bubble: { maxWidth: '82%', borderRadius: 16, paddingHorizontal: 14, paddingVertical: 9 },
  mine: { alignSelf: 'flex-end', backgroundColor: color.tableau, borderBottomRightRadius: 4 }, theirs: { alignSelf: 'flex-start', backgroundColor: color.marge, borderBottomLeftRadius: 4 }, time: { alignSelf: 'flex-end' },
  bar: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: 12, paddingTop: 10, gap: 8, borderTopWidth: 1, borderTopColor: color.ligne }, compose: { flexDirection: 'row', alignItems: 'flex-end', gap: 4 },
  input: { flex: 1, minHeight: 46, maxHeight: 130, borderRadius: 14, backgroundColor: color.marge, paddingHorizontal: 14, paddingVertical: 11, fontFamily: font.texte, fontSize: 16, color: color.encre },
});
