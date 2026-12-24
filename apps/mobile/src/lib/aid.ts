import type { useRouter } from 'expo-router';
import { api } from './api';
import { openUrl } from './hooks';

/** Ouvre la fiche d'une aide, ou son site officiel si la fiche n'existe pas ou si le réseau manque. */
export async function openAid(router: ReturnType<typeof useRouter>, key: string, url: string): Promise<void> {
  try {
    const { id } = await api.get<{ id: string }>(`/opportunities/by-aid/${key}`);
    router.push(`/fiche/${id}`);
  } catch { await openUrl(url); }
}
