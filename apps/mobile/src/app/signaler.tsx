import { REPORT_LABEL, REPORT_REASONS, type ReportReason } from '@educonnect/core';
import { useMutation } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useState } from 'react';
import { View } from 'react-native';
import { api } from '@/lib/api';
import { Button, Chips, Empty, Field, FormError, Page, T } from '@/ui/kit';

export default function ReportScreen() {
  const { targetType, targetId } = useLocalSearchParams<{ targetType: string; targetId: string }>();
  const router = useRouter();
  const [reason, setReason] = useState<ReportReason>('arnaque');
  const [details, setDetails] = useState('');
  const m = useMutation({ mutationFn: () => api.post('/community/reports', { targetType, targetId, reason, details }) });
  if (m.isSuccess) return <Page><Empty title="Signalement envoyé" body="Merci. L’équipe de modération va regarder. L’auteur ne saura pas que c’est vous." action="Fermer" onPress={() => router.back()} /></Page>;
  return (
    <Page footer={<Button label="Envoyer le signalement" busy={m.isPending} onPress={() => m.mutate()} />}>
      <View style={{ gap: 18, paddingTop: 12 }}>
        <T v="h2">Quel est le problème ?</T>
        <View style={{ marginHorizontal: -20 }}><Chips options={REPORT_REASONS.map((k) => ({ key: k, label: REPORT_LABEL[k] }))} value={reason} onChange={setReason} /></View>
        <Field label="Précisions, si besoin" value={details} onChangeText={setDetails} multiline maxLength={500} />
        <FormError error={m.error} />
      </View>
    </Page>
  );
}
