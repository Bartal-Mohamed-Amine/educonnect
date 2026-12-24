import { t, TOPICS, TOPIC_LABEL, type Post, type Topic } from '@educonnect/core';
import { useRouter } from 'expo-router';
import { PenLine } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useDebounced, useGuard, usePages } from '@/lib/hooks';
import { useSettings } from '@/lib/settings';
import { PostItem } from '@/ui/items';
import { Button, Chips, Empty, TabTitle, s, useWide } from '@/ui/kit';
import { PagedList } from '@/ui/list';
import { Search } from '@/ui/search';
import { SideFilters } from '@/ui/site/filters';
import { GUTTER, MAX_WIDTH, color } from '@/ui/theme';

const OPTIONS = [{ key: 'tous' as const, label: 'Tous' }, { key: 'pays' as const, label: 'Mon pays' }, ...TOPICS.map((k) => ({ key: k, label: TOPIC_LABEL[k] }))];
export default function Forum() {
  const router = useRouter();
  const guard = useGuard();
  const wide = useWide();
  const [topic, setTopic] = useState<Topic | 'tous' | 'pays'>('tous');
  const country = useSettings((x) => x.country) ?? undefined;
  const [text, setText] = useState('');
  const q = useDebounced(text.trim());
  const pages = usePages<Post>('posts', '/community/posts', { topic: topic === 'tous' || topic === 'pays' ? undefined : topic, country: topic === 'pays' ? country : undefined, q: q || undefined });
  const write = () => guard(() => router.push({ pathname: '/nouveau-message', params: topic === 'tous' || topic === 'pays' ? {} : { topic } }));
  const pickTopic = (k: typeof topic) => (k === 'pays' && !country ? router.push('/pays') : setTopic(k));
  const header = (
    <View style={wide ? f.wide : [s.column, f.header]}><TabTitle>Forum</TabTitle><Search value={text} onChange={setText} label="Chercher dans le forum" />{wide ? null : <Chips options={OPTIONS} value={topic} onChange={pickTopic} />}</View>
  );
  return (
    <View style={s.page}>
      <PagedList side={wide ? <SideFilters options={OPTIONS} value={topic} onChange={pickTopic}><Button icon={PenLine} label="Écrire" onPress={write} /></SideFilters> : undefined} pages={pages} header={header} render={(post) => <PostItem post={post} />} empty={q ? <Empty title="Aucun résultat" body={t`Personne n’a encore parlé de « ${q} ».`} /> : <Empty title="Lancez la discussion" body="Posez une question ou partagez ce qui a marché pour vous." />} />
      {wide ? null : <View style={f.fab} pointerEvents="box-none"><Button icon={PenLine} label="Écrire" onPress={write} style={f.button} /></View>}
    </View>
  );
}
const f = StyleSheet.create({
  header: { gap: 10, paddingBottom: 12, borderBottomWidth: 1, borderBottomColor: color.ligne },
  wide: { marginHorizontal: -GUTTER, gap: 10, paddingBottom: 8 },
  fab: { position: 'absolute', bottom: 16, width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: GUTTER, alignItems: 'flex-end' }, button: { borderRadius: 26 },
});
