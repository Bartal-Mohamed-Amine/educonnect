import { LANGS, LANG_NAME, tr } from '@educonnect/core';
import { useGlobalSearchParams, usePathname, useRouter } from 'expo-router';
import { Bell, ChevronDown, Send } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { useSession } from '@/lib/api';
import { useBadges } from '@/lib/hooks';
import { updateSettings, useSettings } from '@/lib/settings';
import { Avatar, IconButton, T, useWide } from '../kit';
import { Logo } from '../logo';
import { color } from '../theme';
import { A, Wrap } from './parts';

const LINKS = [
  { href: '/aides', label: 'Aides', also: '/fiche', type: undefined }, { href: '/aides?type=cours', label: 'Cours et logiciels', also: '-', type: 'cours' }, { href: '/bons-plans', label: 'Bons plans', also: '/plan', type: undefined },
  { href: '/destinations', label: 'Étudier à l’étranger', also: '/destination', type: undefined }, { href: '/forum', label: 'Forum', also: '/post', type: undefined },
] as const;

/** Navigation du site sur ordinateur. Sur téléphone, les onglets du bas la remplacent. */
export function SiteHeader() {
  return useWide() ? <Bar /> : null;
}
function Bar() {
  const router = useRouter();
  const path = usePathname();
  const { type } = useGlobalSearchParams<{ type?: string }>();
  const user = useSession((x) => x.user);
  const badges = useBadges();
  return (
    <View role="navigation" style={h.bar}>
      <Wrap style={h.in}>
        <A href="/" label={tr('Accueil')} hover={{ opacity: 0.85 }} style={h.brand}><Logo size={32} /><T raw v="h2" c={color.papier}>EduConnect</T></A>
        <View style={h.links}>{LINKS.map(({ href, label, also, type: kind }) => {
          // Les cours, logiciels et certifications partagent la page des aides.
          const learn = path === '/aides' && ['cours', 'logiciel', 'certification'].includes(String(type));
          const on = kind ? learn : path === '/aides' ? href === path && !learn : path === href || path.startsWith(also);
          return <A key={href} href={href} current={on} hover={h.over} style={[h.link, on && h.on]}><T v="fort" c={color.papier}>{label}</T></A>;
        })}</View>
        <LanguageMenu />
        {user ? (
          <>
            <IconButton icon={Send} label="Messages" c={color.papier} badge={badges.messages} onPress={() => router.push('/messages')} />
            <IconButton icon={Bell} label="Notifications" c={color.papier} badge={badges.notifications} onPress={() => router.push('/notifications')} />
            <A href="/profil" label={tr('Profil')} hover={{ opacity: 0.85 }}><Avatar name={user.name} size={38} /></A>
          </>
        ) : <A href="/connexion" hover={{ backgroundColor: color.papier }} style={h.sign}><T v="fort">Se connecter</T></A>}
      </Wrap>
    </View>
  );
}
function LanguageMenu() {
  const lang = useSettings((x) => x.lang);
  const [open, setOpen] = useState(false);
  useEffect(() => {
    if (!open) return;
    const close = (e: Event) => { if (!(e instanceof KeyboardEvent) || e.key === 'Escape') setOpen(false); };
    // Au tour suivant, sinon le clic qui ouvre le menu le refermerait.
    const timer = setTimeout(() => document.addEventListener('click', close));
    document.addEventListener('keydown', close);
    return () => { clearTimeout(timer); document.removeEventListener('click', close); document.removeEventListener('keydown', close); };
  }, [open]);
  return (
    <View>
      <Pressable accessibilityRole="button" aria-expanded={open} accessibilityLabel={`${tr('Langue')}, ${LANG_NAME[lang]}`} onPress={() => setOpen(!open)} style={h.lang}><T raw v="fort" c={color.papier}>{LANG_NAME[lang]}</T><ChevronDown size={18} color={color.papier} /></Pressable>
      {open ? <View style={h.menu}>{LANGS.map((l) => (
        <Pressable key={l} accessibilityRole="button" aria-pressed={l === lang} onPress={() => { setOpen(false); updateSettings({ lang: l }); }} style={(state) => [h.item, l === lang ? h.itemOn : (state as { hovered?: boolean }).hovered && h.itemOver]}><T raw v={l === lang ? 'fort' : 'texte'}>{LANG_NAME[l]}</T></Pressable>
      ))}</View> : null}
    </View>
  );
}
const h = StyleSheet.create({
  bar: { backgroundColor: color.tableau, zIndex: 10 }, in: { height: 76, flexDirection: 'row', alignItems: 'center', gap: 10 },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 11, marginEnd: 28 }, links: { flex: 1, flexDirection: 'row', gap: 4 },
  link: { height: 76, justifyContent: 'center', paddingHorizontal: 12, borderBottomWidth: 4, borderBottomColor: 'transparent', borderTopWidth: 4, borderTopColor: 'transparent' }, on: { borderBottomColor: color.jaune }, over: { borderBottomColor: color.menthe },
  lang: { flexDirection: 'row', alignItems: 'center', gap: 6, minHeight: 44, paddingHorizontal: 10 },
  menu: { position: 'absolute', top: 48, end: 0, width: 190, padding: 6, borderRadius: 12, backgroundColor: color.papier, boxShadow: '0 12px 32px rgba(10, 67, 51, 0.28)' }, item: { minHeight: 42, justifyContent: 'center', paddingHorizontal: 12, borderRadius: 8 }, itemOn: { backgroundColor: color.jaune }, itemOver: { backgroundColor: color.marge },
  sign: { minHeight: 44, justifyContent: 'center', paddingHorizontal: 20, borderRadius: 10, backgroundColor: color.jaune },
});
