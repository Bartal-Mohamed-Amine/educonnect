import { getLang, tr, type Deal, type Opportunity, type Page } from '@educonnect/core';
import { useInfiniteQuery, useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import * as WebBrowser from 'expo-web-browser';
import { useEffect, useState } from 'react';
import { Alert, Linking, Platform } from 'react-native';
import { api, query, useSession } from './api';

export function useDebounced(value: string, ms = 300): string {
  const [v, set] = useState(value);
  useEffect(() => { const t = setTimeout(() => set(value), ms); return () => clearTimeout(t); }, [value, ms]);
  return v;
}

export function usePages<T>(key: string, path: string, params: Record<string, string | undefined>) {
  const userId = useSession((s) => s.user?.id);
  const q = useInfiniteQuery({
    queryKey: [key, params, userId, getLang()], initialPageParam: 0,
    queryFn: ({ pageParam }) => api.get<Page<T>>(`${path}${query({ ...params, offset: pageParam })}`),
    getNextPageParam: (last) => last.nextOffset,
  });
  return { ...q, items: q.data?.pages.flatMap((p) => p.items) ?? [], more: () => { if (q.hasNextPage && !q.isFetchingNextPage) void q.fetchNextPage(); } };
}

/** Exécute l'action si l'utilisateur est connecté, sinon ouvre la connexion. */
export function useGuard() {
  const user = useSession((s) => s.user);
  const router = useRouter();
  return (action: () => void) => (user ? action() : router.push('/connexion'));
}

export function useSave(type: 'opportunities' | 'deals', item: Pick<Opportunity | Deal, 'id' | 'saved'>) {
  const client = useQueryClient();
  const guard = useGuard();
  const m = useMutation({
    mutationFn: (saved: boolean) => (saved ? api.put(`/${type}/${item.id}/save`) : api.delete(`/${type}/${item.id}/save`)),
    onSettled: () => Promise.all([type, type === 'deals' ? 'deal' : 'opportunity', 'saved'].map((k) => client.invalidateQueries({ queryKey: [k] }))),
    onError: () => notifyUser('Non enregistré', 'Vérifiez votre connexion, puis réessayez.'),
  });
  const saved = m.isPending ? m.variables : item.saved;
  return { saved, toggle: () => guard(() => { if (!m.isPending) m.mutate(!saved); }) };
}

export function useBadges() {
  const user = useSession((s) => s.user);
  return useQuery({ queryKey: ['badges', user?.id], queryFn: () => api.get<{ notifications: number; messages: number }>('/me/badges'), enabled: !!user, refetchInterval: 60_000 }).data ?? { notifications: 0, messages: 0 };
}

export const openUrl = (url: string) => (Platform.OS === 'web' ? Linking.openURL(url) : WebBrowser.openBrowserAsync(url));
export const openMap = (lat: number, lng: number, label: string) => Linking.openURL(
  Platform.OS === 'ios' ? `https://maps.apple.com/?daddr=${lat},${lng}&q=${encodeURIComponent(label)}` : `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`,
);
export function notifyUser(titleKey: string, bodyKey: string) {
  const [title, body] = [tr(titleKey), tr(bodyKey)];  if (Platform.OS === 'web') window.alert(`${title}\n\n${body}`); else Alert.alert(title, body); }
export function confirmAction(titleKey: string, bodyKey: string, labelKey: string, onYes: () => void) {
  const [title, body, label] = [tr(titleKey), tr(bodyKey), tr(labelKey)];
  if (Platform.OS === 'web') { if (window.confirm(`${title}\n\n${body}`)) onYes(); return; }
  Alert.alert(title, body, [{ text: tr('Annuler'), style: 'cancel' }, { text: label, style: 'destructive', onPress: onYes }]);
}
