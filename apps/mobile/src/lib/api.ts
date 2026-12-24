import { getLang, tr, type Me, type Session } from '@educonnect/core';
import Constants from 'expo-constants';
import { create } from 'zustand';
import { secure } from './storage';

const KEY = 'educonnect.refresh';
const host = Constants.expoConfig?.hostUri?.split(':')[0] ?? 'localhost';
export const API_URL = (process.env.EXPO_PUBLIC_API_URL || `http://${host}:3001`).replace(/\/$/, '');

export class ApiError extends Error {
  constructor(readonly status: number, message: string, readonly code: string) { super(tr(message)); }
}

interface SessionState { ready: boolean; user: Me | null; accessToken: string | null; refreshToken: string | null }
export const useSession = create<SessionState>(() => ({ ready: false, user: null, accessToken: null, refreshToken: null }));

export async function setSession(s: Session): Promise<void> {
  useSession.setState({ ready: true, user: s.user, accessToken: s.accessToken, refreshToken: s.refreshToken });
  await secure.set(KEY, s.refreshToken);
}
export async function clearSession(): Promise<void> {
  useSession.setState({ ready: true, user: null, accessToken: null, refreshToken: null });
  await secure.remove(KEY);
}

async function send(method: string, path: string, body: unknown, token: string | null): Promise<unknown> {
  let response: Response;
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 15_000);
  try {
    response = await fetch(`${API_URL}/api${path}`, {
      method, signal: controller.signal,
      headers: { 'Accept-Language': getLang(), ...(body === undefined ? {} : { 'Content-Type': 'application/json' }), ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
  } catch {
    throw new ApiError(0, 'Pas de connexion. Vérifiez votre réseau, puis réessayez.', 'reseau');
  } finally { clearTimeout(timer); }
  if (response.status === 204) return undefined;
  const data = (await response.json().catch(() => null)) as { error?: string; code?: string } | null;
  if (!response.ok) throw new ApiError(response.status, data?.error ?? 'Le serveur ne répond pas correctement. Réessayez.', data?.code ?? 'erreur');
  return data;
}

let refreshing: Promise<string | null> | null = null;
/** Un seul renouvellement à la fois, partagé par toutes les requêtes en attente. */
function refresh(): Promise<string | null> {
  refreshing ??= (async () => {
    const { refreshToken } = useSession.getState();
    if (!refreshToken) return null;
    try {
      const session = (await send('POST', '/auth/refresh', { refreshToken }, null)) as Session;
      await setSession(session);
      return session.accessToken;
    } catch (error) {
      // Hors ligne : on garde la session pour plus tard. Refusée : on déconnecte.
      if (error instanceof ApiError && error.status === 401) { await clearSession(); return null; }
      throw error;
    }
  })().finally(() => { refreshing = null; });
  return refreshing;
}

async function call<T>(method: string, path: string, body?: unknown): Promise<T> {
  let { accessToken } = useSession.getState();
  if (!accessToken && useSession.getState().refreshToken) accessToken = await refresh();
  try { return (await send(method, path, body, accessToken)) as T; } catch (error) {
    if (!(error instanceof ApiError) || error.status !== 401 || error.code !== 'session_expiree' || !accessToken) throw error;
    return (await send(method, path, body, await refresh())) as T;
  }
}
export const api = {
  get: <T>(path: string) => call<T>('GET', path), post: <T>(path: string, body: unknown = {}) => call<T>('POST', path, body),
  put: <T>(path: string, body?: unknown) => call<T>('PUT', path, body), patch: <T>(path: string, body: unknown) => call<T>('PATCH', path, body),
  delete: <T>(path: string, body?: unknown) => call<T>('DELETE', path, body),
};
export const query = (params: Record<string, string | number | undefined>) => {
  const parts = Object.entries(params).filter(([, v]) => v !== undefined && v !== '').map(([k, v]) => `${k}=${encodeURIComponent(String(v))}`);
  return parts.length ? `?${parts.join('&')}` : '';
};

const ME = 'educonnect.me';
/** Au lancement : affiche tout de suite le dernier compte connu, puis le met à jour. */
export async function restoreSession(): Promise<void> {
  const refreshToken = await secure.get(KEY).catch(() => null);
  if (!refreshToken) { useSession.setState({ ready: true }); return; }
  const cached = await secure.get(ME).catch(() => null);
  useSession.setState({ ready: cached !== null, refreshToken, user: cached ? (JSON.parse(cached) as Me) : null });
  await refresh().catch(() => useSession.setState({ ready: true }));
}
useSession.subscribe((next, prev) => {
  if (next.user === prev.user) return;
  void (next.user ? secure.set(ME, JSON.stringify(next.user)) : secure.remove(ME));
});
