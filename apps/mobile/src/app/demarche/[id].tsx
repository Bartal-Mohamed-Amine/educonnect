import { t, APPLICATION_STATUSES, STATUS_LABEL, type Application, type ApplicationStatus } from '@educonnect/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Check, ExternalLink, Plus, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { api, useSession } from '@/lib/api';
import { countdown, formatDay, parseDay, toInputDay } from '@/lib/format';
import { confirmAction, openUrl, useDebounced } from '@/lib/hooks';
import { Button, Chips, Failure, Field, FormError, IconButton, LinkText, Loading, Mark, Page, T, s } from '@/ui/kit';
import { color } from '@/ui/theme';

const TONE: Record<ApplicationStatus, string> = { a_faire: color.jaune, envoye: color.bleu, accepte: color.menthe, refuse: color.rose };

export default function ApplicationScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const userId = useSession((x) => x.user?.id);
  const q = useQuery({ queryKey: ['application', id, userId], queryFn: () => api.get<Application>(`/me/applications/${id}`) });
  if (q.isPending) return <Loading />;
  if (q.isError) return <Page><Failure error={q.error} retry={() => void q.refetch()} /></Page>;
  return <Editor key={q.data.id} application={q.data} userId={userId} />;
}

function Editor({ application, userId }: { application: Application; userId: string | undefined }) {
  const router = useRouter();
  const client = useQueryClient();
  const [notes, setNotes] = useState(application.notes);
  const [due, setDue] = useState(application.dueOn ? toInputDay(application.dueOn) : '');
  const [dueError, setDueError] = useState<string | null>(null);
  const [doc, setDoc] = useState('');
  const key = ['application', application.id, userId];
  const save = useMutation({
    mutationFn: (patch: Partial<Pick<Application, 'status' | 'notes' | 'dueOn' | 'documents'>>) => api.patch<Application>(`/me/applications/${application.id}`, patch),
    // Enchaîner les cases à cocher ne doit pas en perdre une : les envois passent l'un après l'autre.
    scope: { id: `application-${application.id}` },
    onMutate: (patch) => { client.setQueryData<Application>(key, (old) => (old ? { ...old, ...patch } : old)); },
    onError: () => void client.invalidateQueries({ queryKey: key }),
    onSuccess: () => void client.invalidateQueries({ queryKey: ['applications'] }),
  });
  // Les notes s'enregistrent pendant la saisie : quitter l'écran ne les perd pas.
  const settled = useDebounced(notes, 700);
  const { mutate } = save;
  useEffect(() => { if (settled !== application.notes) mutate({ notes: settled }); }, [settled]); // eslint-disable-line react-hooks/exhaustive-deps
  const remove = useMutation({
    mutationFn: () => api.delete(`/me/applications/${application.id}`),
    onSuccess: () => { void client.invalidateQueries({ queryKey: ['applications'] }); void client.invalidateQueries({ queryKey: ['opportunity'] }); router.back(); },
  });
  function saveDue() {
    if (due.trim() === (application.dueOn ? toInputDay(application.dueOn) : '')) return;
    const value = due.trim() ? parseDay(due) : null;
    if (due.trim() && !value) { setDueError('Écrivez la date sous la forme 15/01/2027.'); return; }
    setDueError(null); save.mutate({ dueOn: value });
  }
  const o = application.opportunity;
  const docs = application.documents;
  const done = docs.filter((x) => x.done).length;
  return (
    <Page footer={application.status === 'a_faire' ? <><Button icon={ExternalLink} label="Faire la demande sur le site officiel" onPress={() => void openUrl(o.url)} /><Button kind="contour" label="C’est envoyé" onPress={() => save.mutate({ status: 'envoye' })} /></> : undefined}>
      <View style={a.head}><T v="h1">{o.title}</T><T c={color.encreDouce}>{o.provider}</T>{o.amountLabel ? <Mark v="h3">{o.amountLabel}</Mark> : null}</View>
      <View style={a.chips}><Chips options={APPLICATION_STATUSES.map((k) => ({ key: k, label: STATUS_LABEL[k], tone: TONE[k] }))} value={application.status} onChange={(status) => save.mutate({ status })} /></View>
      <FormError error={save.error ?? remove.error} />
      {application.status === 'accepte' ? <View style={a.win}><T v="h2">Bravo, c’est accordé.</T><T>Racontez comment vous avez fait dans le forum : quelqu’un d’autre n’ose peut-être pas demander.</T><LinkText label="Écrire dans le forum" onPress={() => router.push({ pathname: '/nouveau-message', params: { topic: 'aides' } })} /></View> : null}
      <View style={a.section}>
        <View style={a.line}><T v="h2" style={s.flex}>Documents</T>{docs.length ? <T v="petitFort">{t`${done} sur ${docs.length}`}</T> : null}</View>
        <View>{docs.map((d, i) => (
          <View key={`${i}-${d.label}`} style={a.doc}>
            <Pressable accessibilityRole="checkbox" accessibilityState={{ checked: d.done }} accessibilityLabel={d.label} onPress={() => save.mutate({ documents: docs.map((x, j) => (j === i ? { ...x, done: !x.done } : x)) })} style={a.check}>
              <View style={[a.box, d.done && a.boxOn]}>{d.done ? <Check size={16} color={color.papier} strokeWidth={3} /> : null}</View>
              <T style={s.flex} c={d.done ? color.encreDouce : color.encre}>{d.label}</T>
            </Pressable>
            <IconButton icon={X} label={t`Retirer ${d.label}`} c={color.encreDouce} onPress={() => save.mutate({ documents: docs.filter((_, j) => j !== i) })} />
          </View>
        ))}</View>
        {docs.length < 30 ? <View style={a.line}><View style={s.flex}><Field label="Ajouter un document" value={doc} onChangeText={setDoc} maxLength={160} onSubmitEditing={add} returnKeyType="done" /></View><View style={a.plus}><IconButton icon={Plus} label="Ajouter" onPress={add} /></View></View> : null}
      </View>
      <View style={a.section}>
        <Field label="Date limite" hint={application.dueOn ? t`${formatDay(application.dueOn)}, ${countdown(application.dueOn).toLowerCase()}. Rappels 14 jours et 3 jours avant, puis le jour même.` : 'Ajoutez-la pour recevoir des rappels.'} placeholder="JJ/MM/AAAA" value={due} onChangeText={setDue} onBlur={saveDue} onSubmitEditing={saveDue} error={dueError} inputMode="text" maxLength={10} />
        <Field label="Notes" hint="Numéro de dossier, nom de votre contact…" value={notes} onChangeText={setNotes} multiline maxLength={2000} />
      </View>
      <LinkText label="Supprimer cette démarche" c={color.alerte} onPress={() => confirmAction('Supprimer cette démarche ?', 'Vos notes et votre liste de documents seront perdues.', 'Supprimer', () => remove.mutate())} />
    </Page>
  );
  function add() {
    if (!doc.trim()) return;
    save.mutate({ documents: [...docs, { label: doc.trim(), done: false }] }); setDoc('');
  }
}
const a = StyleSheet.create({
  head: { gap: 6, paddingTop: 8 }, chips: { marginHorizontal: -20, marginVertical: 18 }, section: { gap: 16, marginVertical: 18 }, line: { flexDirection: 'row', alignItems: 'center', gap: 8 }, plus: { paddingTop: 28 },
  doc: { flexDirection: 'row', alignItems: 'center', borderBottomWidth: 1, borderBottomColor: color.ligne }, check: { flex: 1, flexDirection: 'row', gap: 14, alignItems: 'center', minHeight: 54, paddingVertical: 10 },
  box: { width: 24, height: 24, borderRadius: 6, borderWidth: 1.5, borderColor: color.encreDouce, alignItems: 'center', justifyContent: 'center' }, boxOn: { backgroundColor: color.tableau, borderColor: color.tableau },
  win: { backgroundColor: color.menthe, borderRadius: 16, padding: 18, gap: 8, marginBottom: 8 },
});
