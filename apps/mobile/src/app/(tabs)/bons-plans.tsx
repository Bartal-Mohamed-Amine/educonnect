import { DEAL_CATEGORIES, DEAL_LABEL, type Deal, type DealCategory } from '@educonnect/core';
import { useRouter } from 'expo-router';
import { MapPin } from 'lucide-react-native';
import { useState } from 'react';
import { View } from 'react-native';
import { usePages } from '@/lib/hooks';
import { useSettings } from '@/lib/settings';
import { CountryBar } from '@/ui/country-bar';
import { DealItem } from '@/ui/items';
import { Chips, Empty, Row, TabTitle, s, useWide } from '@/ui/kit';
import { PagedList } from '@/ui/list';
import { SideFilters } from '@/ui/site/filters';
import { GUTTER } from '@/ui/theme';

const OPTIONS = [{ key: 'tous' as const, label: 'Tous' }, ...DEAL_CATEGORIES.map((k) => ({ key: k, label: DEAL_LABEL[k] }))];
export default function Deals() {
  const router = useRouter();
  const wide = useWide();
  const [category, setCategory] = useState<DealCategory | 'tous'>('tous');
  const country = useSettings((x) => x.country) ?? undefined;
  const pages = usePages<Deal>('deals', '/deals', { country, category: category === 'tous' ? undefined : category });
  const header = (
    <View style={wide ? { marginHorizontal: -GUTTER } : s.column}><TabTitle>Bons plans</TabTitle>{wide ? null : <><Chips options={OPTIONS} value={category} onChange={setCategory} /><CountryBar /></>}
      {country === 'FR' ? <View style={{ paddingHorizontal: GUTTER, marginTop: 8 }}><Row icon={MapPin} title="Restos U’ autour de moi" detail="Le repas à 1 €, près d’ici" onPress={() => router.push('/resto-u')} /></View> : null}
    </View>
  );
  return <View style={s.page}><PagedList columns side={wide ? <SideFilters options={OPTIONS} value={category} onChange={setCategory}><CountryBar /></SideFilters> : undefined} pages={pages} header={header} render={(item) => <DealItem item={item} />} empty={<Empty title="Pas encore de bon plan ici" body="Regardez une autre catégorie, ou partagez le vôtre dans le forum." action="Ouvrir le forum" onPress={() => router.push('/forum')} />} /></View>;
}
