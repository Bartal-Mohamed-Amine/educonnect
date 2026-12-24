import { t, tr } from '@educonnect/core';
import { studentEmailSchema, type Me } from '@educonnect/core';
import { useMutation } from '@tanstack/react-query';
import { Redirect, Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { ApiError, api, useSession } from '@/lib/api';
import { Button, Empty, Field, FormError, LinkText, Notice, Page, T } from '@/ui/kit';

export default function StudentStatus() {
  const user = useSession((x) => x.user);
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [code, setCode] = useState('');
  const ask = useMutation({
    mutationFn: async () => { const p = studentEmailSchema.safeParse({ email }); if (!p.success) throw new ApiError(400, p.error.issues[0]!.message, 'validation'); await api.post('/auth/student/request', p.data); },
  });
  const confirm = useMutation({ mutationFn: () => api.post<Me>('/auth/student/confirm', { code: code.trim() }), onSuccess: (u) => useSession.setState({ user: u }) });
  if (!user) return <Redirect href="/profil" />;
  const title = <Stack.Screen options={{ title: tr('Statut étudiant') }} />;
  if (user.studentVerified) return <Page>{title}<Empty title="Statut vérifié" body="Un badge accompagne vos messages, et vous pouvez écrire en privé aux autres étudiants." action="Continuer" onPress={() => router.back()} /></Page>;
  return (
    <Page>
      {title}
      <View style={{ gap: 18, paddingTop: 12 }}>
        <T>Votre adresse universitaire prouve que vous êtes étudiant. Elle n’est jamais affichée.</T>
        {ask.isSuccess ? (
          <>
            <Notice>{t`Un code vient de partir vers ${email.trim()}. Il est valable 15 minutes.`}</Notice>
            <Field label="Code à six chiffres" value={code} onChangeText={setCode} inputMode="numeric" autoComplete="one-time-code" maxLength={6} autoFocus onSubmitEditing={() => confirm.mutate()} />
            <FormError error={confirm.error} />
            <Button label="Vérifier" busy={confirm.isPending} disabled={code.trim().length !== 6} onPress={() => confirm.mutate()} />
            <LinkText label="Changer d’adresse ou renvoyer un code" onPress={() => { ask.reset(); confirm.reset(); setCode(''); }} />
          </>
        ) : (
          <><Field label="Adresse universitaire" placeholder="prenom.nom@etu.univ-lille.fr" value={email} onChangeText={setEmail} inputMode="email" autoCapitalize="none" autoCorrect={false} onSubmitEditing={() => ask.mutate()} /><FormError error={ask.error} /><Button label="Recevoir un code" busy={ask.isPending} onPress={() => ask.mutate()} /></>
        )}
      </View>
    </Page>
  );
}
