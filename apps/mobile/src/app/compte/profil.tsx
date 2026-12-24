import { tr } from '@educonnect/core';
import type { Me } from '@educonnect/core';
import { useMutation } from '@tanstack/react-query';
import { Redirect, Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { api, useSession } from '@/lib/api';
import { Button, Field, FormError, Page } from '@/ui/kit';

export default function EditProfile() {
  const user = useSession((x) => x.user);
  return user ? <Form user={user} /> : <Redirect href="/profil" />;
}
function Form({ user }: { user: Me }) {
  const router = useRouter();
  const [f, setF] = useState({ name: user.name, university: user.university ?? '', field: user.field ?? '', city: user.city ?? '' });
  const set = (k: keyof typeof f) => (v: string) => setF({ ...f, [k]: v });
  const m = useMutation({ mutationFn: () => api.patch<Me>('/me', f), onSuccess: (u) => { useSession.setState({ user: u }); router.back(); } });
  return (
    <Page footer={<Button label="Enregistrer" busy={m.isPending} onPress={() => m.mutate()} />}>
      <Stack.Screen options={{ title: tr('Mon profil') }} />
      <View style={{ gap: 18, paddingTop: 12 }}>
        <Field label="Prénom ou pseudo" value={f.name} onChangeText={set('name')} maxLength={60} />
        <Field label="Établissement" hint="Visible dans le forum. Facultatif." value={f.university} onChangeText={set('university')} maxLength={120} />
        <Field label="Études" hint="Facultatif." value={f.field} onChangeText={set('field')} maxLength={120} />
        <Field label="Ville" hint="Facultatif." value={f.city} onChangeText={set('city')} maxLength={80} />
        <FormError error={m.error} />
      </View>
    </Page>
  );
}
