import { t, forgotSchema, loginSchema, registerSchema, resetSchema, type Session } from '@educonnect/core';
import { useMutation } from '@tanstack/react-query';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ApiError, api, setSession } from '@/lib/api';
import { useSettings } from '@/lib/settings';
import { Button, Field, FormError, LinkText, Notice, Page, T } from '@/ui/kit';
import { Logo } from '@/ui/logo';
import { color } from '@/ui/theme';

type Mode = 'connexion' | 'inscription' | 'oubli' | 'code';
const TITLE: Record<Mode, string> = { connexion: 'Content de vous revoir', inscription: 'Créer un compte', oubli: 'Mot de passe oublié', code: 'Choisissez un nouveau mot de passe' };
const ACTION: Record<Mode, string> = { connexion: 'Se connecter', inscription: 'Créer mon compte', oubli: 'Recevoir un code', code: 'Changer le mot de passe' };

export default function SignIn() {
  const router = useRouter();
  const [mode, setMode] = useState<Mode>('connexion');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [code, setCode] = useState('');
  const m = useMutation({
    mutationFn: async () => {
      const schema = { connexion: loginSchema, inscription: registerSchema, oubli: forgotSchema, code: resetSchema }[mode];
      const parsed = schema.safeParse({ email, password, name, code, country: useSettings.getState().country, lang: useSettings.getState().lang });
      if (!parsed.success) throw new ApiError(400, parsed.error.issues[0]!.message, 'validation');
      if (mode === 'oubli') { await api.post('/auth/forgot-password', parsed.data); setPassword(''); setMode('code'); return; }
      if (mode === 'code') await api.post('/auth/reset-password', parsed.data);
      await setSession(await api.post<Session>(mode === 'inscription' ? '/auth/register' : '/auth/login', mode === 'code' ? { email, password } : parsed.data));
      if (router.canGoBack()) router.back(); else router.replace('/');
    },
  });
  const go = (next: Mode) => { m.reset(); setMode(next); };
  const submit = () => { if (!m.isPending) m.mutate(); };
  return (
    <Page>
      <View style={c.head}><View style={c.logo}><Logo size={30} /></View><T v="h1">{TITLE[mode]}</T>
        {mode === 'inscription' ? <T c={color.encreDouce}>Pour suivre vos démarches, recevoir les rappels et participer au forum.</T> : null}
        {mode === 'oubli' ? <T c={color.encreDouce}>Nous vous envoyons un code à six chiffres.</T> : null}</View>
      <View style={c.form}>
        {mode === 'code' ? <Notice>{t`Si un compte existe pour ${email.trim()}, un code vient d’arriver. Il est valable 15 minutes.`}</Notice> : null}
        {mode === 'inscription' ? <Field label="Prénom ou pseudo" hint="Visible dans le forum." value={name} onChangeText={setName} autoComplete="given-name" maxLength={60} /> : null}
        {mode !== 'code' ? <Field label="Email" value={email} onChangeText={setEmail} inputMode="email" autoCapitalize="none" autoCorrect={false} autoComplete="email" onSubmitEditing={mode === 'oubli' ? submit : undefined} />
          : <Field label="Code reçu par email" value={code} onChangeText={setCode} inputMode="numeric" autoComplete="one-time-code" maxLength={6} />}
        {mode !== 'oubli' ? <Field label={mode === 'code' ? 'Nouveau mot de passe' : 'Mot de passe'} hint={mode === 'connexion' ? undefined : '10 caractères au moins. Trois mots au hasard font l’affaire.'} value={password} onChangeText={setPassword} secureTextEntry autoCapitalize="none" autoComplete={mode === 'connexion' ? 'current-password' : 'new-password'} onSubmitEditing={submit} /> : null}
        <FormError error={m.error} />
        <Button label={ACTION[mode]} busy={m.isPending} onPress={submit} />
        {mode === 'inscription' ? <T v="petit" c={color.encreDouce}>En créant un compte, vous acceptez les conditions d’utilisation et la politique de confidentialité, à lire depuis le profil.</T> : null}
      </View>
      <View style={c.links}>
        {mode === 'connexion' ? <><LinkText label="Créer un compte" onPress={() => go('inscription')} /><LinkText label="Mot de passe oublié" onPress={() => go('oubli')} /></> : <LinkText label="J’ai déjà un compte" onPress={() => go('connexion')} />}
        {mode === 'code' ? <LinkText label="Renvoyer un code" onPress={() => go('oubli')} /> : null}
      </View>
    </Page>
  );
}
const c = StyleSheet.create({ head: { gap: 8, paddingTop: 8 }, logo: { width: 54, height: 54, borderRadius: 14, backgroundColor: color.tableau, alignItems: 'center', justifyContent: 'center', marginBottom: 8 }, form: { gap: 18, marginTop: 24 }, links: { gap: 14, marginTop: 26 } });
