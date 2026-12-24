import { TOPICS, TOPIC_LABEL, type Post, type Topic } from '@educonnect/core';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { api, useSession } from '@/lib/api';
import { Button, Chips, Field, FormError, NeedAccount, Notice, Page, T } from '@/ui/kit';

export default function NewPost() {
  const params = useLocalSearchParams<{ topic?: string }>();
  const router = useRouter();
  const client = useQueryClient();
  const user = useSession((x) => x.user);
  const [topic, setTopic] = useState<Topic>(TOPICS.find((t) => t === params.topic) ?? 'aides');
  const [body, setBody] = useState('');
  const m = useMutation({ mutationFn: () => api.post<Post>('/community/posts', { topic, body: body.trim() }), onSuccess: async (p) => { await client.invalidateQueries({ queryKey: ['posts'] }); router.replace(`/post/${p.id}`); } });
  if (!user) return <Page><NeedAccount why="Votre prénom accompagne vos messages." /></Page>;
  return (
    <Page footer={<Button label="Publier" busy={m.isPending} disabled={body.trim().length < 10} onPress={() => m.mutate()} />}>
      <View style={{ gap: 18, paddingTop: 12 }}>
        <View style={{ gap: 8 }}><T v="fort">Sujet</T><View style={{ marginHorizontal: -20 }}><Chips options={TOPICS.map((k) => ({ key: k, label: TOPIC_LABEL[k] }))} value={topic} onChange={setTopic} /></View></View>
        <Field label="Votre message" hint="Tout le monde peut le lire. N’écrivez ni numéro de dossier, ni RIB, ni adresse." value={body} onChangeText={setBody} multiline maxLength={3000} autoFocus />
        <FormError error={m.error} />
        <Notice>Personne d’EduConnect ne vous demandera d’argent, de mot de passe ou de carte bancaire. Signalez ceux qui le font.</Notice>
      </View>
    </Page>
  );
}
