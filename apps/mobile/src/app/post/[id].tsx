import { TOPIC_LABEL, t, type Author, type Comment, type Post } from '@educonnect/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Heart, SendHorizontal } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { api, useSession } from '@/lib/api';
import { confirmAction, useGuard } from '@/lib/hooks';
import { AuthorLine } from '@/ui/items';
import { Failure, Field, FormError, IconButton, LinkText, Loading, Page, T, s } from '@/ui/kit';
import { color } from '@/ui/theme';

type Data = { post: Post; comments: Comment[] };
export default function PostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const router = useRouter();
  const client = useQueryClient();
  const guard = useGuard();
  const userId = useSession((x) => x.user?.id);
  const [text, setText] = useState('');
  const key = ['post', id, userId];
  const q = useQuery({ queryKey: key, queryFn: () => api.get<Data>(`/community/posts/${id}`) });
  const refresh = () => Promise.all([client.invalidateQueries({ queryKey: key }), client.invalidateQueries({ queryKey: ['posts'] })]);
  const like = useMutation({
    mutationFn: (on: boolean) => (on ? api.put(`/community/posts/${id}/like`) : api.delete(`/community/posts/${id}/like`)),
    onMutate: (on) => { client.setQueryData<Data>(key, (d) => (d ? { ...d, post: { ...d.post, liked: on, likes: d.post.likes + (on ? 1 : -1) } } : d)); }, onSettled: refresh,
  });
  const comment = useMutation({ mutationFn: () => api.post(`/community/posts/${id}/comments`, { body: text.trim() }), onSuccess: () => { setText(''); return refresh(); } });
  const remove = useMutation({
    mutationFn: (commentId?: string) => api.delete(commentId ? `/community/comments/${commentId}` : `/community/posts/${id}`),
    onSuccess: async (_, commentId) => { if (commentId) return void (await refresh()); await client.invalidateQueries({ queryKey: ['posts'] }); router.back(); },
  });
  const write = useMutation({ mutationFn: (to: string) => api.put<{ id: string }>(`/community/conversations/with/${to}`), onSuccess: (c) => router.push(`/conversation/${c.id}`) });
  const block = useMutation({ mutationFn: (who: Author) => api.put(`/community/blocks/${who.id}`), onSuccess: async () => { await client.invalidateQueries({ queryKey: ['posts'] }); router.back(); } });
  if (q.isPending) return <Loading />;
  if (q.isError) return <Page><Failure error={q.error} retry={() => void q.refetch()} /></Page>;
  const { post, comments } = q.data;
  const report = (targetType: 'post' | 'comment', targetId: string) => guard(() => router.push({ pathname: '/signaler', params: { targetType, targetId } }));
  return (
    <Page onRefresh={() => void q.refetch()} refreshing={q.isRefetching} footer={
      <View style={c.reply}>
        <View style={s.flex}><Field label="Votre réponse" value={text} onChangeText={setText} maxLength={1500} multiline style={c.replyInput} /></View>
        <View style={c.send}><IconButton icon={SendHorizontal} label="Envoyer la réponse" onPress={() => guard(() => { if (text.trim() && !comment.isPending) comment.mutate(); })} /></View>
      </View>
    }>
      <View style={c.post}>
        <AuthorLine author={post.author} date={post.createdAt} />
        <T raw>{post.body}</T>
        <View style={c.actions}>
          <T v="petitFort" c={color.tableau} style={s.flex}>{TOPIC_LABEL[post.topic]}</T>
          <T v="petit">{post.likes}</T><IconButton icon={Heart} label={post.liked ? 'Je n’aime plus' : 'J’aime'} fill={post.liked ? color.rose : undefined} onPress={() => guard(() => like.mutate(!post.liked))} />
        </View>
        <View style={c.links}>
          {post.mine ? <LinkText label="Supprimer" c={color.alerte} onPress={() => confirmAction('Supprimer ce message ?', 'Les réponses seront supprimées aussi.', 'Supprimer', () => remove.mutate(undefined))} /> : (
            <>
              <LinkText label={t`Écrire à ${post.author.name}`} onPress={() => guard(() => write.mutate(post.author.id))} />
              <LinkText label="Signaler" c={color.encreDouce} onPress={() => report('post', post.id)} />
              <LinkText label="Bloquer" c={color.encreDouce} onPress={() => guard(() => confirmAction(t`Bloquer ${post.author.name} ?`, 'Vous ne verrez plus vos messages respectifs.', 'Bloquer', () => block.mutate(post.author)))} />
            </>
          )}
        </View>
        <FormError error={write.error ?? comment.error ?? remove.error ?? block.error} />
        {(write.error as { code?: string } | null)?.code === 'non_verifie' ? <LinkText label="Vérifier mon statut" onPress={() => router.push('/compte/statut')} /> : null}
      </View>
      <T v="h2" style={c.title}>{comments.length === 0 ? 'Pas encore de réponse' : comments.length === 1 ? '1 réponse' : t`${comments.length} réponses`}</T>
      {comments.map((x) => (
        <View key={x.id} style={c.comment}><AuthorLine author={x.author} date={x.createdAt} /><T raw>{x.body}</T>
          {x.mine ? <LinkText label="Supprimer" c={color.encreDouce} onPress={() => confirmAction('Supprimer cette réponse ?', 'Elle disparaîtra pour tout le monde.', 'Supprimer', () => remove.mutate(x.id))} /> : <LinkText label="Signaler" c={color.encreDouce} onPress={() => report('comment', x.id)} />}
        </View>
      ))}
    </Page>
  );
}
const c = StyleSheet.create({
  post: { gap: 14, paddingVertical: 12 }, actions: { flexDirection: 'row', alignItems: 'center' }, links: { flexDirection: 'row', flexWrap: 'wrap', columnGap: 20, rowGap: 6 }, title: { marginTop: 20 },
  comment: { gap: 10, paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: color.ligne }, reply: { flexDirection: 'row', alignItems: 'flex-end', gap: 4 }, send: { paddingBottom: 4 }, replyInput: { minHeight: 50, maxHeight: 130 },
});
