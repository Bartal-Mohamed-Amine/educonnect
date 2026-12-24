import { t, KIND_LABEL, OPPORTUNITY_KINDS, type Opportunity, type OpportunityKind } from '@educonnect/core';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Bookmark } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { useDebounced, useGuard, usePages } from '@/lib/hooks';
import { useSettings } from '@/lib/settings';
import { CountryBar } from '@/ui/country-bar';
import { OpportunityItem } from '@/ui/items';
import { Chips, Empty, IconButton, TabTitle, s, useWide } from '@/ui/kit';
import { PagedList } from '@/ui/list';
import { Search } from '@/ui/search';
import { SideFilters } from '@/ui/site/filters';
import { GUTTER, KIND_COLOR, color } from '@/ui/theme';

type Filter = OpportunityKind | 'echeance';
const OPTIONS: { key: Filter; label: string; tone?: string }[] = [
  { key: 'aide', label: 'Aides', tone: KIND_COLOR.aide },
  ...OPPORTUNITY_KINDS.filter((k) => k !== 'aide').map((k) => ({ key: k, label: KIND_LABEL[k], tone: KIND_COLOR[k] })),
  { key: 'echeance', label: 'Bientôt clôturées', tone: KIND_COLOR.aide },
];
const TITLE: Record<Filter, string> = { aide: 'Bourses et aides', echeance: 'Bientôt clôturées', cours: 'Cours gratuits', certification: 'Certifications', logiciel: 'Logiciels gratuits' };
export default function Opportunities() {
  const router = useRouter();
  const wide = useWide();
  const guard = useGuard();
  // Le filtre est dans l'adresse : un lien partagé ouvre la même liste.
  const params = useLocalSearchParams<{ type?: string; q?: string }>();
  const filter = OPTIONS.find((x) => x.key === params.type)?.key ?? 'aide';
  const setFilter = (type: Filter) => router.setParams({ type, q: undefined });
  const [text, setText] = useState(params.q ?? '');
  useEffect(() => { setText(params.q ?? ''); }, [params.q, params.type]);
  const country = useSettings((x) => x.country) ?? undefined;
  const q = useDebounced(text.trim());
  // Une recherche porte sur tout le catalogue, quel que soit l'onglet choisi.
  const pages = usePages<Opportunity>('opportunities', '/opportunities', q ? { q } : filter === 'echeance' ? { sort: 'echeance', country } : { kind: filter, country });
  const header = (
    <View style={[o.header, wide && o.wideHeader]}>
      <View style={[s.column, wide && o.wide]}><TabTitle right={<IconButton icon={Bookmark} label="Mes enregistrés" onPress={() => guard(() => router.push('/enregistres'))} />}>{q ? 'Aides et ressources' : TITLE[filter]}</TabTitle>
        <Search value={text} onChange={setText} label="Bourse, logement, Python…" /></View>
      {q || wide ? null : <View style={[s.column, o.chips]}><Chips options={OPTIONS} value={filter} onChange={setFilter} /><CountryBar /></View>}
    </View>
  );
  return (
    <View style={s.page}>
      <PagedList side={wide ? <SideFilters options={OPTIONS} value={filter} onChange={(k) => { setText(''); setFilter(k); }}><CountryBar /></SideFilters> : undefined} pages={pages} header={header} render={(item) => <OpportunityItem item={item} showKind={!!q} />}
        empty={q ? <Empty title="Aucun résultat" body={t`Rien ne correspond à « ${q} ». Essayez un mot plus court.`} /> : <Empty title="Rien pour l’instant" body="Aucune clôture n’approche. Revenez bientôt." />} />
    </View>
  );
}
const o = StyleSheet.create({ header: { borderBottomWidth: 1, borderBottomColor: color.ligne, paddingBottom: 14 }, chips: { marginTop: 12 }, wide: { maxWidth: 'none' as never, alignSelf: 'stretch', marginHorizontal: -GUTTER, width: 'auto' }, wideHeader: { borderBottomWidth: 0, paddingBottom: 8 } });
