import { LANG_NAME, countryName, t } from '@educonnect/core';
import { useRouter } from 'expo-router';
import { BadgeCheck, Bell, Bookmark, Calculator, CircleHelp, ClipboardList, Globe, Info, Languages, LogOut, Plane, PlusCircle, Send, ShieldAlert, ShieldCheck, UserRound } from 'lucide-react-native';
import { StyleSheet, View } from 'react-native';
import { api, clearSession, useSession } from '@/lib/api';
import { useBadges } from '@/lib/hooks';
import { unregisterPush } from '@/lib/push';
import { useSettings } from '@/lib/settings';
import { Avatar, Button, Mark, Page, Row, T, TabTitle, Verified, s, useWide } from '@/ui/kit';
import { GUTTER, color } from '@/ui/theme';

async function logout() {
  const { refreshToken } = useSession.getState();
  await unregisterPush();
  if (refreshToken) await api.post('/auth/logout', { refreshToken: useSession.getState().refreshToken ?? refreshToken }).catch(() => undefined);
  await clearSession();
}
export default function Profile() {
  const router = useRouter();
  const wide = useWide();
  const user = useSession((x) => x.user);
  const badges = useBadges();
  const { lang, country } = useSettings();
  const go = (href: string) => () => router.push(href as never);
  return (
    <View style={s.page}>
      {wide ? null : <View style={s.column}><TabTitle>Profil</TabTitle></View>}
      <Page>
        {wide ? <View style={{ marginHorizontal: -GUTTER }}><TabTitle>Profil</TabTitle></View> : null}
        {user ? (
          <View style={p.who}>
            <Avatar name={user.name} size={60} />
            <View style={s.flex}><T raw v="h2">{user.name}</T><T c={color.encreDouce}>{user.university ?? user.email}</T>{user.studentVerified ? <Verified label="Étudiant vérifié" /> : null}</View>
          </View>
        ) : (
          <View style={p.guest}><T>Créez un compte pour suivre vos démarches, recevoir les rappels et écrire dans le forum.</T><Button label="Se connecter ou créer un compte" onPress={go('/connexion')} /></View>
        )}
        <Row icon={Calculator} title="Mes droits" detail="Vos réponses restent sur cet appareil" onPress={go('/droits')} />
        <Row icon={Plane} title="Étudier à l’étranger" detail="Frais, visa et travail, pays par pays" onPress={go('/destinations')} />
        {user ? (
          <>
            <Row icon={ClipboardList} title="Mes démarches" onPress={go('/demarches')} />
            <Row icon={Bookmark} title="Enregistrés" onPress={go('/enregistres')} />
            <Row icon={Send} title="Messages" onPress={go('/messages')} right={badges.messages ? <Mark>{badges.messages === 1 ? '1 non lu' : t`${badges.messages} non lus`}</Mark> : undefined} />
            {user.studentVerified ? null : <Row icon={BadgeCheck} title="Vérifier mon statut étudiant" detail="Nécessaire pour envoyer un message privé" onPress={go('/compte/statut')} />}
            <T v="h2" style={p.title}>Réglages</T>
            <Row icon={UserRound} title="Modifier mon profil" onPress={go('/compte/profil')} />
            <Row icon={Bell} title="Notifications" onPress={go('/compte/notifications')} />
            <Row icon={ShieldCheck} title="Sécurité et données" onPress={go('/compte/securite')} />
          </>
        ) : null}
        {user && user.role !== 'student' ? (
          <><T v="h2" style={p.title}>Équipe</T><Row icon={ShieldAlert} title="Signalements" onPress={go('/admin/signalements')} />{user.role === 'admin' ? <Row icon={PlusCircle} title="Catalogue" onPress={go('/admin/catalogue')} /> : null}</>
        ) : null}
        <T v="h2" style={p.title}>Langue et pays</T>
        <Row icon={Languages} title={LANG_NAME[lang]} detail="Langue de l’application" onPress={go('/langue')} />
        <Row icon={Globe} title={country ? countryName(country) : 'Choisir mon pays d’études'} detail="Pays d’études" onPress={go('/pays')} />
        <T v="h2" style={p.title}>Aide</T>
        <Row icon={CircleHelp} title="Questions fréquentes" onPress={go('/info/faq')} />
        <Row icon={Info} title="À propos" onPress={go('/info/a-propos')} />
        <Row icon={ShieldCheck} title="Confidentialité" onPress={go('/info/confidentialite')} />
        <Row icon={ClipboardList} title="Conditions d’utilisation" onPress={go('/info/conditions')} />
        {user ? <Row icon={LogOut} danger title="Se déconnecter" onPress={() => void logout()} right={<View />} /> : null}
      </Page>
    </View>
  );
}
const p = StyleSheet.create({ who: { flexDirection: 'row', gap: 16, alignItems: 'center', paddingVertical: 16 }, guest: { gap: 14, padding: 18, marginVertical: 8, borderRadius: 16, backgroundColor: color.marge }, title: { marginTop: 30, marginBottom: 4 } });
