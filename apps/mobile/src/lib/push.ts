import { tr } from '@educonnect/core';
import Constants from 'expo-constants';
import * as Device from 'expo-device';
import * as Notifications from 'expo-notifications';
import { Platform } from 'react-native';
import { api } from './api';

const native = Platform.OS !== 'web';
if (native) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: false, shouldSetBadge: false }),
  });
}
let current: string | null = null;

/** ask=false : enregistre le téléphone seulement si l'autorisation existe déjà. */
export async function registerPush(ask: boolean): Promise<'ok' | 'refuse' | 'indisponible'> {
  const projectId: string | undefined = Constants.expoConfig?.extra?.eas?.projectId;
  if (!native || !Device.isDevice || !projectId) return 'indisponible';
  let { granted, canAskAgain } = await Notifications.getPermissionsAsync();
  if (!granted && ask && canAskAgain) ({ granted } = await Notifications.requestPermissionsAsync());
  if (!granted) return 'refuse';
  if (Platform.OS === 'android') await Notifications.setNotificationChannelAsync('default', { name: tr('Rappels et messages'), importance: Notifications.AndroidImportance.DEFAULT });
  current = (await Notifications.getExpoPushTokenAsync({ projectId })).data;
  await api.put('/me/push-token', { token: current });
  return 'ok';
}
export async function unregisterPush(): Promise<void> {
  if (!current) return;
  const token = current; current = null;
  await api.delete('/me/push-token', { token }).catch(() => undefined);
}
export function onPushOpened(go: (link: string) => void): () => void {
  if (!native) return () => undefined;
  const sub = Notifications.addNotificationResponseReceivedListener((r) => {
    const link = r.notification.request.content.data?.link;
    if (typeof link === 'string' && /^\/(fiche|demarche|post|conversation)\/[0-9a-f-]+$/.test(link)) go(link);
  });
  return () => sub.remove();
}
