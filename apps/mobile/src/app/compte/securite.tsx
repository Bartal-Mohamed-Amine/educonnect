import { tr } from '@educonnect/core';
import { passwordSchema, type Author, type Session } from '@educonnect/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Redirect, Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { Platform, Share, StyleSheet, View } from 'react-native';
import { ApiError, api, clearSession, setSession, useSession } from '@/lib/api';
import { confirmAction } from '@/lib/hooks';
import { useSituation } from '@/lib/situation';
import { Button, Field, FormError, LinkText, Notice, Page, Row, T } from '@/ui/kit';

async function exportData() {
  const text = JSON.stringify(await api.get('/me/export'), null, 2);
  if (Platform.OS !== 'web') { await Share.share({ title: 'Mes données EduConnect', message: text }); return; }
  const url = URL.createObjectURL(new Blob([text], { type: 'application/json' }));
  Object.assign(document.createElement('a'), { href: url, download: 'educonnect-mes-donnees.json' }).click();
  URL.revokeObjectURL(url);
}
export default function Security() {
  const user = useSession((x) => x.user);
  const router = useRouter();
  const client = useQueryClient();
  const [current, setCurrent] = useState('');
  const [next, setNext] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const change = useMutation({
    mutationFn: async () => { const p = passwordSchema.safeParse(next); if (!p.success) throw new ApiError(400, p.error.issues[0]!.message, 'validation'); await setSession(await api.post<Session>('/auth/change-password', { currentPassword: current, password: next })); },
    onSuccess: () => { setCurrent(''); setNext(''); },
  });
  const blocked = useQuery({ queryKey: ['blocks', user?.id], queryFn: () => api.get<Author[]>('/community/blocks'), enabled: !!user });
  const unblock = useMutation({ mutationFn: (id: string) => api.delete(`/community/blocks/${id}`), onSuccess: () => Promise.all([client.invalidateQueries({ queryKey: ['blocks'] }), client.invalidateQueries({ queryKey: ['posts'] })]) });
  const download = useMutation({ mutationFn: exportData });
  const remove = useMutation({ mutationFn: () => api.delete('/auth/account', { password: confirmPassword }), onSuccess: async () => { useSituation.getState().erase(); await clearSession(); router.dismissTo('/'); } });
  if (!user) return <Redirect href="/profil" />;
  return (
    <Page>
      <Stack.Screen options={{ title: tr('Sécurité et données') }} />
      <View style={x.section}><T v="h2">Changer de mot de passe</T>
        <Field label="Mot de passe actuel" value={current} onChangeText={setCurrent} secureTextEntry autoComplete="current-password" />
        <Field label="Nouveau mot de passe" hint="10 caractères au moins. Vos autres appareils seront déconnectés." value={next} onChangeText={setNext} secureTextEntry autoComplete="new-password" />
        <FormError error={change.error} />{change.isSuccess ? <Notice>Mot de passe changé.</Notice> : null}
        <Button kind="contour" label="Changer le mot de passe" busy={change.isPending} disabled={!current || !next} onPress={() => change.mutate()} /></View>
      {blocked.data?.length ? <View style={x.section}><T v="h2">Personnes bloquées</T><View>{blocked.data.map((b) => <Row key={b.id} title={b.name} right={<LinkText label="Débloquer" onPress={() => unblock.mutate(b.id)} />} />)}</View></View> : null}
      <View style={x.section}><T v="h2">Récupérer mes données</T><T>Un fichier avec votre profil, vos démarches et vos messages.</T><FormError error={download.error} /><Button kind="contour" label="Exporter mes données" busy={download.isPending} onPress={() => download.mutate()} /></View>
      <View style={x.section}><T v="h2">Supprimer mon compte</T><T>Tout est effacé tout de suite : démarches, messages, publications. C’est définitif.</T>
        <Field label="Votre mot de passe" value={confirmPassword} onChangeText={setConfirmPassword} secureTextEntry autoComplete="current-password" /><FormError error={remove.error} />
        <Button kind="danger" label="Supprimer mon compte" busy={remove.isPending} disabled={!confirmPassword} onPress={() => confirmAction('Supprimer votre compte ?', 'Cette action est définitive.', 'Supprimer', () => remove.mutate())} /></View>
    </Page>
  );
}
const x = StyleSheet.create({ section: { gap: 14, marginTop: 12, marginBottom: 26 } });
