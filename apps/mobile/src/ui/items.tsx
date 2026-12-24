import type { Deal, Opportunity, Post } from '@educonnect/core';
import { KIND_LABEL, TOPIC_LABEL, flag, t, tr } from '@educonnect/core';
import { useRouter } from 'expo-router';
import { Bookmark, Heart, MessageCircle } from 'lucide-react-native';
import { memo } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { ago, countdown, daysUntil, formatPrice } from '@/lib/format';
import { useSave } from '@/lib/hooks';
import { Avatar, IconButton, Mark, T, Verified, s, useWide } from './kit';
import { GUTTER, KIND_COLOR, MAX_WIDTH, color } from './theme';

export function SaveButton({ type, item }: { type: 'opportunities' | 'deals'; item: Pick<Opportunity | Deal, 'id' | 'saved'> }) {
  const { saved, toggle } = useSave(type, item);
  return <IconButton icon={Bookmark} label={saved ? 'Retirer des enregistrés' : 'Enregistrer'} onPress={toggle} fill={saved ? color.jaune : undefined} />;
}
export function Deadline({ date }: { date: string }) {
  const n = daysUntil(date);
  return <T v="petitFort" c={n <= 14 ? color.alerte : color.encreDouce}>{n < 0 ? 'Clôturé' : countdown(date)}</T>;
}

export const OpportunityItem = memo(function OpportunityItem({ item, showKind }: { item: Opportunity; showKind?: boolean }) {
  const router = useRouter();
  const wide = useWide();
  return (
    <View style={[st.item, wide && st.wide]}>
      <Pressable accessibilityRole="button" onPress={() => router.push(`/fiche/${item.id}`)} style={({ pressed }) => [s.flex, st.gap, pressed && s.pressed]}>
        <T v="h3">{item.title}</T>
        <T v="petit" c={color.encreDouce}>{showKind ? `${item.provider}, ${tr(KIND_LABEL[item.kind]).toLowerCase()}` : item.provider}</T>
        <T numberOfLines={2}>{item.summary}</T>
        <View style={st.meta}>
          {item.amountLabel ? <Mark tone={KIND_COLOR[item.kind]}>{item.amountLabel}</Mark> : null}
          {item.deadline ? <Deadline date={item.deadline} /> : null}
        </View>
      </Pressable>
      <SaveButton type="opportunities" item={item} />
    </View>
  );
});

export const DealItem = memo(function DealItem({ item }: { item: Deal }) {
  const router = useRouter();
  const wide = useWide();
  return (
    <View style={[st.item, wide && st.wide]}>
      <Pressable accessibilityRole="button" onPress={() => router.push(`/plan/${item.id}`)} style={({ pressed }) => [s.flex, st.gap, pressed && s.pressed]}>
        <Mark v="h2">{item.offerLabel}</Mark>
        <T v="h3">{item.title}</T>
        <T v="petit" c={color.encreDouce}>{item.company}</T>
        {item.priceCents !== null && item.regularPriceCents !== null ? (
          <T v="petit">{t`${formatPrice(item.priceCents)} au lieu de ${formatPrice(item.regularPriceCents)}`}</T>
        ) : <T numberOfLines={2}>{item.summary}</T>}
      </Pressable>
      <SaveButton type="deals" item={item} />
    </View>
  );
});

export function AuthorLine({ author, date }: { author: Post['author']; date: string }) {
  return (
    <View style={st.author}>
      <Avatar name={author.name} />
      <View style={s.flex}>
        <View style={st.name}><T raw v="fort">{author.name}</T>{author.country ? <T raw v="petit">{flag(author.country)}</T> : null}{author.studentVerified ? <Verified /> : null}</View>
        <T v="petit" c={color.encreDouce} numberOfLines={1}>{author.university ? `${author.university}, ${ago(date)}` : ago(date)}</T>
      </View>
    </View>
  );
}
export const PostItem = memo(function PostItem({ post }: { post: Post }) {
  const router = useRouter();
  const wide = useWide();
  return (
    <Pressable accessibilityRole="button" onPress={() => router.push(`/post/${post.id}`)} style={({ pressed }) => [st.post, wide && st.wide, pressed && s.pressed]}>
      <AuthorLine author={post.author} date={post.createdAt} />
      <T raw numberOfLines={6}>{post.body}</T>
      <View style={st.counts}>
        <T v="petitFort" c={color.tableau} style={s.flex}>{TOPIC_LABEL[post.topic]}</T>
        <View style={st.count}><Heart size={17} color={color.encreDouce} fill={post.liked ? color.rose : 'none'} /><T v="petit">{post.likes}</T></View>
        <View style={st.count}><MessageCircle size={17} color={color.encreDouce} /><T v="petit">{post.comments}</T></View>
      </View>
    </Pressable>
  );
});

export const st = StyleSheet.create({
  item: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', flexDirection: 'row', alignItems: 'flex-start', gap: 4, paddingStart: GUTTER, paddingEnd: 8, paddingVertical: 18, borderBottomWidth: 1, borderBottomColor: color.ligne },
  wide: { maxWidth: 'none' as never, paddingStart: 0, paddingEnd: 0, paddingVertical: 24 }, gap: { gap: 5 }, meta: { flexDirection: 'row', flexWrap: 'wrap', alignItems: 'center', gap: 12, marginTop: 4 },
  author: { flexDirection: 'row', gap: 12, alignItems: 'center' }, name: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  post: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: GUTTER, paddingVertical: 18, gap: 12, borderBottomWidth: 1, borderBottomColor: color.ligne },
  counts: { flexDirection: 'row', gap: 18, alignItems: 'center' }, count: { flexDirection: 'row', gap: 6, alignItems: 'center' },
});
