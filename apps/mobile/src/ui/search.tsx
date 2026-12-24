import { tr } from '@educonnect/core';
import { Search as Icon, X } from 'lucide-react-native';
import { StyleSheet, TextInput, View } from 'react-native';
import { IconButton, arabic, inputWay, s } from './kit';
import { GUTTER, color, font } from './theme';

export function Search({ value, onChange, label }: { value: string; onChange: (v: string) => void; label: string }) {
  return (
    <View style={x.box}><Icon size={20} color={color.encreDouce} />
      <TextInput {...inputWay()} style={[s.input, arabic(font.texte), x.input]} value={value} onChangeText={onChange} placeholder={tr(label)} accessibilityLabel={tr(label)} placeholderTextColor={color.encreDouce} returnKeyType="search" autoCorrect={false} />
      {value ? <IconButton icon={X} label="Effacer la recherche" onPress={() => onChange('')} c={color.encreDouce} /> : null}
    </View>
  );
}
const x = StyleSheet.create({ box: { flexDirection: 'row', alignItems: 'center', marginHorizontal: GUTTER, paddingStart: 14, borderRadius: 12, backgroundColor: color.marge }, input: { minHeight: 48, minWidth: 0, paddingHorizontal: 10 } });
