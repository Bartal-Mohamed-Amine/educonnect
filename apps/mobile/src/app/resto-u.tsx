import { t } from '@educonnect/core';
import type { Place } from '@educonnect/core';
import { useMutation } from '@tanstack/react-query';
import * as Location from 'expo-location';
import { LocateFixed, Navigation } from 'lucide-react-native';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { ApiError, api } from '@/lib/api';
import { openMap } from '@/lib/hooks';
import { Button, Chips, Empty, FormError, IconButton, Loading, Page, T, s } from '@/ui/kit';
import { color } from '@/ui/theme';

const CITIES = {
  paris: { label: 'Paris', lat: 48.8466, lng: 2.3444 }, lyon: { label: 'Lyon', lat: 45.7578, lng: 4.8351 }, marseille: { label: 'Marseille', lat: 43.2965, lng: 5.3698 },
  toulouse: { label: 'Toulouse', lat: 43.6045, lng: 1.4442 }, lille: { label: 'Lille', lat: 50.6292, lng: 3.0573 }, bordeaux: { label: 'Bordeaux', lat: 44.8378, lng: -0.5792 },
  montpellier: { label: 'Montpellier', lat: 43.6108, lng: 3.8767 }, strasbourg: { label: 'Strasbourg', lat: 48.5734, lng: 7.7521 }, rennes: { label: 'Rennes', lat: 48.1173, lng: -1.6778 },
  nantes: { label: 'Nantes', lat: 47.2184, lng: -1.5536 }, grenoble: { label: 'Grenoble', lat: 45.1885, lng: 5.7245 }, nice: { label: 'Nice', lat: 43.7102, lng: 7.262 },
};
type City = keyof typeof CITIES;

export default function Restaurants() {
  const [city, setCity] = useState<City | 'moi'>('moi');
  const find = useMutation({
    mutationFn: async (from: City | 'moi') => {
      let point: { lat: number; lng: number };
      if (from === 'moi') {
        const { granted } = await Location.requestForegroundPermissionsAsync();
        if (!granted) throw new ApiError(0, 'Sans votre position, choisissez une ville dans la liste.', 'position');
        try {
          const { coords } = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
          point = { lat: coords.latitude, lng: coords.longitude };
        } catch { throw new ApiError(0, 'Votre position est introuvable. Choisissez une ville dans la liste.', 'position'); }
      } else point = CITIES[from];
      return api.post<Place[]>('/places/nearby', { lat: point.lat, lng: point.lng, radiusKm: 10 });
    },
  });
  const go = (from: City | 'moi') => { setCity(from); find.mutate(from); };
  return (
    <Page>
      <View style={r.head}>
        <T>Un plat et deux accompagnements pour 1 €, avec votre carte étudiante ou Izly.</T>
        <Button icon={LocateFixed} label="Autour de moi" onPress={() => go('moi')} busy={find.isPending && city === 'moi'} />
        <T v="petit" c={color.encreDouce}>Votre position sert à cette recherche et n’est pas enregistrée.</T>
      </View>
      <View style={r.chips}><Chips options={(Object.keys(CITIES) as City[]).map((key) => ({ key, label: CITIES[key].label }))} value={city as City} onChange={go} /></View>
      <FormError error={find.error} />
      {find.isPending ? <Loading /> : null}
      {find.data?.map((p) => (
        <View key={p.id} style={r.place}>
          <View style={s.flex}><T v="h3">{p.name}</T><T>{p.address}{p.city ? `, ${p.city}` : ''}</T>{p.hours ? <T v="petit" c={color.encreDouce}>{p.hours}</T> : null}</View>
          <T v="petitFort">{t`${p.distanceKm.toLocaleString('fr-FR')} km`}</T>
          <IconButton icon={Navigation} label={t`Itinéraire vers ${p.name}`} onPress={() => void openMap(p.lat, p.lng, p.name)} />
        </View>
      ))}
      {find.data?.length === 0 ? <Empty title="Aucun resto U’ à moins de 10 km" body="Essayez une autre ville." /> : null}
    </Page>
  );
}
const r = StyleSheet.create({ head: { gap: 12, paddingTop: 8 }, chips: { marginHorizontal: -20, marginVertical: 16 }, place: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 14, borderBottomWidth: 1, borderBottomColor: color.ligne } });
