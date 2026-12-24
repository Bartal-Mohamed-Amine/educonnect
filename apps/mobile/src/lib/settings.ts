import AsyncStorage from '@react-native-async-storage/async-storage';
import { LANGS, isCountry, isRtl, setLang, type Lang, type Me } from '@educonnect/core';
import { reloadAppAsync } from 'expo';
import { getLocales } from 'expo-localization';
import { I18nManager, Platform } from 'react-native';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { api, useSession } from './api';

const device = getLocales()[0];
const deviceLang: Lang = LANGS.find((l) => l === device?.languageCode) ?? 'en';
/** Sert seulement à proposer un pays en tête de liste, jamais à le choisir à la place de l'utilisateur. */
export const suggestedCountry = device?.regionCode && isCountry(device.regionCode) ? device.regionCode : null;

interface Settings { lang: Lang; /** Pays d'études : décide des aides et bons plans affichés. */ country: string | null; hydrated: boolean }
export const useSettings = create<Settings>()(persist(
  (): Settings => ({ lang: deviceLang, country: null, hydrated: false }),
  {
    name: 'educonnect.reglages', version: 1, storage: createJSONStorage(() => AsyncStorage), partialize: ({ lang, country }) => ({ lang, country }),
    merge: (saved, current) => {
      const s = saved as Partial<Settings> | undefined;
      return { ...current, lang: LANGS.find((l) => l === s?.lang) ?? current.lang, country: s?.country && isCountry(s.country) ? s.country : null };
    },
    onRehydrateStorage: () => () => { applyLang(useSettings.getState().lang); useSettings.setState({ hydrated: true }); },
  },
));
/** L'arabe se lit de droite à gauche. Le navigateur s'adapte tout de suite, un téléphone doit relancer l'app. */
function applyLang(lang: Lang): boolean {
  setLang(lang);
  const rtl = isRtl(lang);
  if (Platform.OS === 'web') { document.documentElement.lang = lang; document.documentElement.dir = rtl ? 'rtl' : 'ltr'; return false; }
  const flip = I18nManager.isRTL !== rtl;
  if (flip) { I18nManager.allowRTL(rtl); I18nManager.forceRTL(rtl); }
  return flip;
}
setLang(deviceLang);

/** Change le réglage sur le téléphone et, si un compte est ouvert, pour ses rappels et ses emails. */
export function updateSettings(patch: Partial<Pick<Settings, 'lang' | 'country'>>): void {
  const flip = patch.lang ? applyLang(patch.lang) : false;
  useSettings.setState(patch);
  // Laisse le temps d'écrire le réglage avant de relancer.
  if (flip) setTimeout(() => void reloadAppAsync('langue'), 300);
  if (useSession.getState().user) void api.patch<Me>('/me', patch).then((user) => useSession.setState({ user })).catch(() => undefined);
}
