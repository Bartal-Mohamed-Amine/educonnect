import { t, tr } from '@educonnect/core';
import { DEAL_CATEGORIES, DEAL_LABEL, KIND_LABEL, OPPORTUNITY_KINDS, dealInput, opportunityInput, type DealCategory, type OpportunityKind } from '@educonnect/core';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { Stack, useRouter } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ApiError, api } from '@/lib/api';
import { formatDay, parseDay } from '@/lib/format';
import { confirmAction, openUrl } from '@/lib/hooks';
import { Button, Chips, Failure, Field, FormError, LinkText, Loading, Page, T } from '@/ui/kit';
import { color } from '@/ui/theme';

type Stale = { id: string; title: string; url: string; verifiedOn: string; type: 'opportunities' | 'deals' };
const lines = (t: string) => t.split('\n').map((x) => x.trim()).filter(Boolean);
const EMPTY = { title: '', provider: '', summary: '', url: '', label: '', deadline: '', steps: '', documents: '', tags: '', countries: '' };

export default function Catalogue() {
  const router = useRouter();
  const client = useQueryClient();
  const [type, setType] = useState<'fiche' | 'plan'>('fiche');
  const [kind, setKind] = useState<OpportunityKind>('aide');
  const [category, setCategory] = useState<DealCategory>('repas');
  const [f, setF] = useState(EMPTY);
  const set = (k: keyof typeof EMPTY) => (v: string) => setF({ ...f, [k]: v });
  const stale = useQuery({ queryKey: ['stale'], queryFn: () => api.get<Stale[]>('/admin/catalog/stale') });
  const refresh = () => Promise.all(['stale', 'opportunities', 'deals'].map((k) => client.invalidateQueries({ queryKey: [k] })));
  const act = useMutation({ mutationFn: (x: { item: Stale; action: 'verify' | 'unpublish' }) => api.post(`/admin/catalog/${x.item.type}/${x.item.id}/${x.action}`), onSuccess: refresh });
  const create = useMutation({
    mutationFn: async () => {
      const date = f.deadline.trim() ? parseDay(f.deadline) : null;
      if (f.deadline.trim() && !date) throw new ApiError(400, 'Écrivez la date sous la forme 15/01/2027.', 'validation');
      const countries = f.countries.toUpperCase().split(/[\s,;]+/).filter(Boolean);
      const input = type === 'fiche'
        ? opportunityInput.safeParse({ countries, kind, title: f.title, provider: f.provider, summary: f.summary, url: f.url.trim(), amountLabel: f.label.trim() || null, deadline: date, steps: lines(f.steps), documents: lines(f.documents), tags: f.tags.split(',').map((x) => x.trim()).filter(Boolean) })
        : dealInput.safeParse({ countries, category, title: f.title, company: f.provider, summary: f.summary, url: f.url.trim(), offerLabel: f.label, validUntil: date, conditions: lines(f.documents) });
      if (!input.success) throw new ApiError(400, `${input.error.issues[0]!.path.join('.')} : ${input.error.issues[0]!.message}`, 'validation');
      return api.post<{ id: string }>(`/admin/catalog/${type === 'fiche' ? 'opportunities' : 'deals'}`, input.data);
    },
    onSuccess: async ({ id }) => { setF(EMPTY); await refresh(); router.push(type === 'fiche' ? `/fiche/${id}` : `/plan/${id}`); },
  });
  return (
    <Page>
      <Stack.Screen options={{ title: tr('Catalogue') }} />
      <View style={x.section}><T v="h2">À relire</T>
        <T c={color.encreDouce}>Fiches vérifiées il y a plus de 90 jours, ou dont la date est passée.</T>
        {stale.isPending ? <Loading /> : stale.isError ? <Failure error={stale.error} retry={() => void stale.refetch()} /> : stale.data.length ? stale.data.map((i) => (
          <View key={i.id} style={x.item}><T v="fort">{i.title}</T><T v="petit" c={color.encreDouce}>{t`Relu le ${formatDay(i.verifiedOn)}`}</T>
            <View style={x.links}><LinkText label="Ouvrir la source" onPress={() => void openUrl(i.url)} /><LinkText label="Toujours exact" onPress={() => act.mutate({ item: i, action: 'verify' })} /><LinkText label="Dépublier" c={color.alerte} onPress={() => confirmAction('Dépublier cette fiche ?', 'Elle ne sera plus visible.', 'Dépublier', () => act.mutate({ item: i, action: 'unpublish' }))} /></View></View>
        )) : <T>Tout est à jour.</T>}<FormError error={act.error} /></View>
      <View style={x.section}><T v="h2">Ajouter</T>
        <View style={x.bleed}><Chips options={[{ key: 'fiche', label: 'Une fiche' }, { key: 'plan', label: 'Un bon plan' }]} value={type} onChange={setType} /></View>
        <View style={x.bleed}>{type === 'fiche' ? <Chips options={OPPORTUNITY_KINDS.map((k) => ({ key: k, label: KIND_LABEL[k] }))} value={kind} onChange={setKind} /> : <Chips options={DEAL_CATEGORIES.map((k) => ({ key: k, label: DEAL_LABEL[k] }))} value={category} onChange={setCategory} />}</View>
        <Field label="Titre" value={f.title} onChangeText={set('title')} maxLength={140} />
        <Field label={type === 'fiche' ? 'Organisme' : 'Marque'} value={f.provider} onChangeText={set('provider')} maxLength={100} />
        <Field label="Résumé" value={f.summary} onChangeText={set('summary')} multiline maxLength={300} />
        <Field label="Lien officiel" placeholder="https://" value={f.url} onChangeText={set('url')} inputMode="url" autoCapitalize="none" autoCorrect={false} />
        <Field label={type === 'fiche' ? 'Montant' : 'Offre'} hint={type === 'fiche' ? 'Exemple : jusqu’à 500 €. Facultatif.' : 'Exemple : -30 %'} value={f.label} onChangeText={set('label')} maxLength={type === 'fiche' ? 80 : 40} />
        <Field label={type === 'fiche' ? 'Date limite' : 'Valable jusqu’au'} hint="Facultatif." placeholder="JJ/MM/AAAA" value={f.deadline} onChangeText={set('deadline')} maxLength={10} />
        <Field label="Pays concernés" hint="Codes à deux lettres, séparés par des virgules. Vide : le monde entier." placeholder="MA, TN" value={f.countries} onChangeText={set('countries')} autoCapitalize="characters" autoCorrect={false} />
        {type === 'fiche' ? <Field label="Étapes" hint="Une par ligne." value={f.steps} onChangeText={set('steps')} multiline /> : null}
        <Field label={type === 'fiche' ? 'Documents' : 'Conditions'} hint="Une ligne chacun." value={f.documents} onChangeText={set('documents')} multiline />
        {type === 'fiche' ? <Field label="Mots-clés" hint="Séparés par des virgules." value={f.tags} onChangeText={set('tags')} /> : null}
        <FormError error={create.error} /><Button label="Publier" busy={create.isPending} onPress={() => create.mutate()} /></View>
    </Page>
  );
}
const x = StyleSheet.create({ section: { gap: 14, marginTop: 12, marginBottom: 30 }, item: { gap: 4, paddingVertical: 12, borderBottomWidth: 1, borderBottomColor: color.ligne }, links: { flexDirection: 'row', flexWrap: 'wrap', gap: 18 }, bleed: { marginHorizontal: -20 } });
