import { tr } from '@educonnect/core';
import { Tabs } from 'expo-router/js-tabs';
import { Compass, House, MessagesSquare, Tag, UserRound } from 'lucide-react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { arabic, useWide } from '@/ui/kit';
import { color, font } from '@/ui/theme';

const TABS = [
  { name: 'index', title: 'Accueil', Icon: House }, { name: 'aides', title: 'Explorer', Icon: Compass },
  { name: 'bons-plans', title: 'Bons plans', Icon: Tag }, { name: 'forum', title: 'Forum', Icon: MessagesSquare },
  { name: 'profil', title: 'Profil', Icon: UserRound },
] as const;

export default function TabsLayout() {
  const { bottom } = useSafeAreaInsets();
  const wide = useWide();
  return (
    <Tabs screenOptions={{
      headerShown: false, tabBarActiveTintColor: color.tableau, tabBarInactiveTintColor: color.encreDouce,
      tabBarLabelStyle: { fontFamily: arabic(font.texteFort)?.fontFamily ?? font.texteFort, fontSize: 12, lineHeight: 16 },
      // Sur ordinateur, la navigation est en haut du site.
      tabBarStyle: wide ? { display: 'none' } : { backgroundColor: color.papier, borderTopColor: color.ligne, height: 72 + bottom, paddingTop: 6, paddingBottom: bottom + 6 },
      tabBarLabelPosition: 'below-icon', sceneStyle: { backgroundColor: color.papier },
    }}>
      {TABS.map(({ name, title, Icon }) => (
        <Tabs.Screen key={name} name={name} options={{ title: tr(title), tabBarIcon: ({ color: c, focused }) => <Icon size={23} color={c} strokeWidth={focused ? 2.5 : 1.8} /> }} />
      ))}
    </Tabs>
  );
}
