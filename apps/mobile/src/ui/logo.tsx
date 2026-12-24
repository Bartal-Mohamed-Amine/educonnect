import Svg, { Path } from 'react-native-svg';
import { color } from './theme';

/** Un E fait de lignes de texte. La ligne du milieu est surlignée : celle qui vous concerne. */
export function Logo({ size = 32, ink = color.papier }: { size?: number; ink?: string }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64" accessibilityRole="image" accessibilityLabel="EduConnect">
      <Path fill={ink} d="M10 6h44v13H23v26h31v13H10z" />
      <Path fill={color.jaune} d="M19 25.5h44l-5 13H19z" />
    </Svg>
  );
}
