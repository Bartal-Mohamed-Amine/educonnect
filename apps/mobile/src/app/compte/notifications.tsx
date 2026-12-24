import { tr } from '@educonnect/core';
import type { Me } from '@educonnect/core';
import { useMutation } from '@tanstack/react-query';
import { Redirect, Stack } from 'expo-router';
import { useState } from 'react';
import { Switch, View } from 'react-native';
import { api, useSession } from '@/lib/api';
import { registerPush } from '@/lib/push';
import { Button, FormError, Notice, Page, Row, T } from '@/ui/kit';
import { color, isWeb } from '@/ui/theme';

const PUSH = { ok: 'C’est activé sur ce téléphone.', refuse: 'Autorisez EduConnect dans les réglages de votre téléphone, puis réessayez.', indisponible: 'Les alertes ne sont pas disponibles sur cet appareil. Vos rappels restent visibles dans l’application.' };
export default function NotificationSettings() {
  const user = useSession((x) => x.user);
  const m = useMutation({ mutationFn: (patch: Partial<Me>) => api.patch<Me>('/me', patch), onSuccess: (u) => useSession.setState({ user: u }) });
  const push = useMutation({ mutationFn: () => registerPush(true) });
  const [local, setLocal] = useState<Partial<Me>>({});
  if (!user) return <Redirect href="/profil" />;
  const toggle = (k: 'notifyDeadlines' | 'notifyCommunity' | 'notifyMessages', label: string) => {
    const value = (m.isPending ? local[k] : undefined) ?? user[k];
    return <Switch accessibilityLabel={label} value={value} onValueChange={(v) => { setLocal({ [k]: v }); m.mutate({ [k]: v }); }} trackColor={{ true: color.tableau, false: color.ligne }} thumbColor={color.papier} {...(isWeb ? { activeThumbColor: color.papier } : null)} />;
  };
  return (
    <Page>
      <Stack.Screen options={{ title: tr('Notifications') }} />
      <Row title="Dates limites" detail="14 jours, 3 jours avant et le jour même" right={toggle('notifyDeadlines', 'Dates limites')} />
      <Row title="Réponses dans le forum" right={toggle('notifyCommunity', 'Réponses dans le forum')} />
      <Row title="Messages privés" right={toggle('notifyMessages', 'Messages privés')} />
      <View style={{ gap: 12, marginTop: 28 }}>
        <T v="h2">Alertes sur ce téléphone</T>
        {push.data ? <Notice>{PUSH[push.data]}</Notice> : <T>Recevez les rappels même quand l’application est fermée.</T>}
        <Button kind="contour" label="Activer les alertes" busy={push.isPending} onPress={() => push.mutate()} />
        <FormError error={m.error ?? push.error} />
      </View>
    </Page>
  );
}
