import type { Application, Opportunity, Page as Paged } from '@educonnect/core';
import { countryName, evaluate, flag, t } from '@educonnect/core';
import { useQuery } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Bell, Globe, MapPin, Send } from 'lucide-react-native';
import { useMemo } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { AREAS } from '@/lib/areas';
import { api, useSession } from '@/lib/api';
import { useBadges, useGuard } from '@/lib/hooks';
import { useSettings } from '@/lib/settings';
import { usePageTitle } from '@/lib/title';
import { useSituation } from '@/lib/situation';
import { Amount, Board } from '@/ui/board';
import { Deadline } from '@/ui/items';
import { Button, IconButton, LinkText, Row, T, s, useWide } from '@/ui/kit';
import { Logo } from '@/ui/logo';
import { SiteHome } from '@/ui/site/home';
import { GUTTER, MAX_WIDTH, color } from '@/ui/theme';

export default function Home() {
  return useWide() ? <SiteHome /> : <PhoneHome />;
}
function PhoneHome() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const guard = useGuard();
  usePageTitle('EduConnect');
  const user = useSession((x) => x.user);
  const badges = useBadges();
  const country = useSettings((x) => x.country);
  const { situation, done } = useSituation();
  const report = useMemo(() => (done ? evaluate(situation) : null), [situation, done]);
  const deadlines = useQuery({ queryKey: ['opportunities', 'accueil', country], queryFn: () => api.get<Paged<Opportunity>>(`/opportunities?sort=echeance&limit=4${country ? `&country=${country}` : ''}`) });
  const applications = useQuery({ queryKey: ['applications', user?.id], queryFn: () => api.get<Application[]>('/me/applications'), enabled: !!user });
  const todo = applications.data?.filter((a) => a.status === 'a_faire').slice(0, 3) ?? [];

  const dates = (
    <View style={h.section}>
            <T v="h2">Dates à ne pas manquer</T>
            <View>{deadlines.data?.items.map((o) => <Row key={o.id} title={o.title} detail={o.amountLabel} right={<Deadline date={o.deadline!} />} onPress={() => router.push(`/fiche/${o.id}`)} />)}</View>
          </View>
  );

  return (
    <ScrollView style={h.page} contentContainerStyle={{ paddingBottom: 40 }}>
      <StatusBar style="light" />
      <Board top={insets.top}>
        <View style={h.top}>
          <Logo size={30} /><T v="h2" c={color.papier} style={s.flex}>EduConnect</T>
          <IconButton icon={Send} label="Messages" c={color.papier} badge={badges.messages} onPress={() => guard(() => router.push('/messages'))} />
          <IconButton icon={Bell} label="Notifications" c={color.papier} badge={badges.notifications} onPress={() => guard(() => router.push('/notifications'))} />
        </View>
        {report ? (
          <>
            <Amount report={report} />
            <Button kind="jaune" label="Voir mes aides une par une" onPress={() => router.push('/droits')} />
          </>
        ) : (
          <>
            <T v="h1" c={color.papier}>Étudier sans se ruiner.</T>
            <T c={color.papier}>Bourses, cours et logiciels gratuits, réductions et entraide entre étudiants. Dans votre pays ou à l’étranger.</T>
            <Button kind="jaune" label="Trouver mes aides" onPress={() => router.push('/simulateur')} />
          </>
        )}
      </Board>

      <View style={h.body}>
        <View style={h.areas}>{AREAS.map(({ href, title, detail, Icon, tone }) => (
          <Pressable key={title} accessibilityRole="button" onPress={() => router.push(href)} style={({ pressed }) => [h.area, pressed && s.pressed]}>
            <View style={[h.tone, { backgroundColor: tone }]}><Icon size={21} color={color.encre} /></View>
            <View style={s.flex}><T v="h3">{title}</T><T v="petit" c={color.encreDouce} numberOfLines={1}>{detail}</T></View>
          </Pressable>
        ))}</View>

        {todo.length ? (
          <View style={h.section}>
            <T v="h2">À faire</T>
            <View>{todo.map((a) => {
              const left = a.documents.filter((d) => !d.done).length;
              return <Row key={a.id} title={a.opportunity.title} detail={left === 0 ? 'Dossier prêt à envoyer' : left === 1 ? '1 document à réunir' : t`${left} documents à réunir`} right={a.dueOn ? <Deadline date={a.dueOn} /> : undefined} onPress={() => router.push(`/demarche/${a.id}`)} />;
            })}</View>
            <LinkText label="Toutes mes démarches" onPress={() => router.push('/demarches')} />
          </View>
        ) : null}

        {deadlines.data?.items.length ? dates : null}

        {country === 'FR' ? (
          <View style={[h.section, h.meal]}>
            <T v="h2">Manger pour 1 €</T>
            <T>Depuis mai 2026, le repas au resto U’ est à 1 € pour tous les étudiants, boursiers ou non.</T>
            <Button kind="contour" icon={MapPin} label="Trouver un resto U’" onPress={() => router.push('/resto-u')} />
          </View>
        ) : null}
        <Row title={country ? countryName(country) : 'Choisir mon pays d’études'} detail={country ? 'Pays d’études. Touchez pour en changer.' : 'Pour voir aussi les aides et bons plans de ce pays'} left={country ? <T raw style={h.flag}>{flag(country)}</T> : <Globe size={21} color={color.tableau} />} onPress={() => router.push('/pays')} />
      </View>
    </ScrollView>
  );
}
const h = StyleSheet.create({
  page: { flex: 1, backgroundColor: color.papier }, top: { flexDirection: 'row', alignItems: 'center', gap: 10, marginEnd: -10 }, areas: { gap: 4, marginTop: -8 }, area: { flexDirection: 'row', alignItems: 'center', gap: 14, minHeight: 62 }, tone: { width: 44, height: 44, borderRadius: 10, alignItems: 'center', justifyContent: 'center' },
  body: { width: '100%', maxWidth: MAX_WIDTH, alignSelf: 'center', paddingHorizontal: GUTTER, paddingTop: 28, gap: 36 }, section: { gap: 10 },
  flag: { fontSize: 24, lineHeight: 32 }, meal: { backgroundColor: color.marge, borderRadius: 16, padding: 20, gap: 12 },
});
