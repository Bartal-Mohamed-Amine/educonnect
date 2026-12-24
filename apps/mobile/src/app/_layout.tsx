import { AtkinsonHyperlegibleNext_400Regular } from '@expo-google-fonts/atkinson-hyperlegible-next/400Regular';
import { AtkinsonHyperlegibleNext_600SemiBold } from '@expo-google-fonts/atkinson-hyperlegible-next/600SemiBold';
import { BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque/700Bold';
import { BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque/800ExtraBold';
import { IBMPlexSansArabic_400Regular } from '@expo-google-fonts/ibm-plex-sans-arabic/400Regular';
import { IBMPlexSansArabic_600SemiBold } from '@expo-google-fonts/ibm-plex-sans-arabic/600SemiBold';
import { IBMPlexSansArabic_700Bold } from '@expo-google-fonts/ibm-plex-sans-arabic/700Bold';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { QueryClient, focusManager } from '@tanstack/react-query';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { isRtl, tr } from '@educonnect/core';
import { useFonts } from 'expo-font';
import { Stack, useRouter, type ErrorBoundaryProps } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { StatusBar } from 'expo-status-bar';
import { ArrowRight } from 'lucide-react-native';
import { useEffect } from 'react';
import { AppState, Platform, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { ApiError, restoreSession, useSession } from '@/lib/api';
import { useSettings } from '@/lib/settings';
import { onPushOpened, registerPush } from '@/lib/push';
import { Empty, IconButton, Page, arabic, useWide } from '@/ui/kit';
import { SiteBack } from '@/ui/site/back';
import { SiteHeader } from '@/ui/site/header';
import { color, font, isWeb } from '@/ui/theme';

void SplashScreen.preventAutoHideAsync();

/** Un lien direct ou une alerte ouvre sa page par-dessus l'accueil : le retour marche toujours. */
export const unstable_settings = { initialRouteName: '(tabs)' };

const DAY = 864e5;
const client = new QueryClient({
  defaultOptions: {
    queries: { staleTime: 60_000, gcTime: 7 * DAY, retry: (n, e) => n < 2 && !(e instanceof ApiError && e.status >= 400 && e.status < 500) },
  },
});
const persister = createAsyncStoragePersister({ storage: AsyncStorage, key: 'educonnect.cache' });
/** Consultable hors ligne. Les messages privés et le forum ne sont pas écrits sur le disque. */
const OFFLINE = new Set(['opportunities', 'opportunity', 'deals', 'deal', 'saved', 'applications', 'application']);

export function ErrorBoundary({ retry }: ErrorBoundaryProps) {
  return <Page topInset><Empty title="Cette page a planté" body="Réessayez. Si cela continue, fermez puis rouvrez l’application." action="Réessayer" onPress={() => void retry()} /></Page>;
}

export default function RootLayout() {
  const [fonts, fontError] = useFonts({ BricolageGrotesque_700Bold, BricolageGrotesque_800ExtraBold, AtkinsonHyperlegibleNext_400Regular, AtkinsonHyperlegibleNext_600SemiBold, IBMPlexSansArabic_400Regular, IBMPlexSansArabic_600SemiBold, IBMPlexSansArabic_700Bold });
  const ready = useSession((s) => s.ready);
  const userId = useSession((s) => s.user?.id);
  const router = useRouter();
  const wide = useWide();
  const { hydrated, lang } = useSettings();
  const shown = (fonts || fontError !== null) && ready && hydrated;

  useEffect(() => { void restoreSession(); }, []);
  useEffect(() => { if (shown) void SplashScreen.hideAsync(); }, [shown]);
  useEffect(() => {
    if (!userId) return;
    void registerPush(false).catch(() => undefined);
    // Nouveau téléphone : on reprend le pays du compte s'il n'y en a pas encore ici.
    const account = useSession.getState().user;
    if (account?.country && !useSettings.getState().country) useSettings.setState({ country: account.country });
  }, [userId]);
  useEffect(() => (shown ? onPushOpened((link) => router.push(link as never)) : undefined), [shown, router]);
  useEffect(() => {
    // Un changement de compte ne doit jamais montrer les données du précédent.
    return useSession.subscribe((next, prev) => { if (prev.user && next.user?.id !== prev.user.id) client.clear(); });
  }, []);
  useEffect(() => {
    if (Platform.OS === 'web') return;
    const sub = AppState.addEventListener('change', (state) => focusManager.setFocused(state === 'active'));
    return () => sub.remove();
  }, []);

  // Toute l'interface est relue dans la nouvelle langue ; le catalogue est redemandé au serveur.
  useEffect(() => { void client.invalidateQueries(); }, [lang]);

  if (!shown) return null;
  return (
    <SafeAreaProvider>
      <PersistQueryClientProvider client={client} persistOptions={{ persister, maxAge: 7 * DAY, buster: `3-${lang}`, dehydrateOptions: { shouldDehydrateQuery: (q) => q.state.status === 'success' && OFFLINE.has(String(q.queryKey[0])) } }}>
        <StatusBar style="auto" />
        <View style={{ flex: 1 }} {...(isWeb ? { dir: isRtl(lang) ? 'rtl' : 'ltr' } : null)}>
        <SiteHeader key={`site-${lang}`} />
        <Stack key={lang} screenOptions={{
          ...(wide ? { header: ({ options }) => <SiteBack title={options.title} right={options.headerRight?.({ canGoBack: true })} /> } : null),
          // Le navigateur ne retourne pas la flèche de retour.
          ...(isWeb && isRtl(lang) ? { headerLeft: ({ canGoBack }) => <IconButton icon={ArrowRight} label="Retour" onPress={() => (canGoBack && router.canGoBack() ? router.back() : router.replace('/'))} /> } : null),
          headerTintColor: color.tableau, headerTitleStyle: { fontSize: 17, fontFamily: arabic(font.titre)?.fontFamily ?? font.titre }, headerShadowVisible: false,
          headerStyle: { backgroundColor: color.papier }, contentStyle: { backgroundColor: color.papier }, headerBackButtonDisplayMode: 'minimal', title: '',
        }}>
          <Stack.Screen name="(tabs)" options={{ headerShown: false }} />
          <Stack.Screen name="simulateur" options={{ title: tr('Mes droits') }} />
          <Stack.Screen name="droits" options={{ title: tr('Mes droits') }} />
          <Stack.Screen name="connexion" options={{ presentation: 'modal' }} />
          <Stack.Screen name="nouveau-message" options={{ presentation: 'modal', title: tr('Nouveau message') }} />
          <Stack.Screen name="signaler" options={{ presentation: 'modal', title: tr('Signaler') }} />
          <Stack.Screen name="demarches" options={{ title: tr('Mes démarches') }} />
          <Stack.Screen name="enregistres" options={{ title: tr('Enregistrés') }} />
          <Stack.Screen name="messages" options={{ title: tr('Messages') }} />
          <Stack.Screen name="notifications" options={{ title: tr('Notifications') }} />
          <Stack.Screen name="resto-u" options={{ title: tr('Restos U’ autour de moi') }} />
          <Stack.Screen name="destinations" options={{ title: tr('Étudier à l’étranger') }} />
          <Stack.Screen name="langue" options={{ presentation: 'modal', title: tr('Langue') }} />
          <Stack.Screen name="pays" options={{ presentation: 'modal' }} />
        </Stack>
        </View>
      </PersistQueryClientProvider>
    </SafeAreaProvider>
  );
}
