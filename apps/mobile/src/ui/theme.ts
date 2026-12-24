import { Platform } from 'react-native';

/** Tableau vert, papier blanc, surligneurs. Chaque surligneur a un sens, jamais une décoration. */
export const color = {
  tableau: '#0E5A45',
  tableauFonce: '#0A4333',
  encre: '#12241D',
  encreDouce: '#4C5F57',
  papier: '#FFFFFF',
  marge: '#EEF4F0',
  ligne: '#D5E0DA',
  jaune: '#FFE45C',
  rose: '#FFC2D6',
  bleu: '#C3E1FF',
  menthe: '#BFF0D0',
  alerte: '#B81D3C',
} as const;

export const font = {
  titre: 'BricolageGrotesque_700Bold',
  titreFort: 'BricolageGrotesque_800ExtraBold',
  texte: 'AtkinsonHyperlegibleNext_400Regular',
  texteFort: 'AtkinsonHyperlegibleNext_600SemiBold',
} as const;

/** Les polices latines n'ont pas de lettres arabes. */
export const ARABIC: Record<string, string> = {
  [font.titre]: 'IBMPlexSansArabic_700Bold', [font.titreFort]: 'IBMPlexSansArabic_700Bold', [font.texte]: 'IBMPlexSansArabic_400Regular', [font.texteFort]: 'IBMPlexSansArabic_600SemiBold',
};
export const KIND_COLOR = { aide: color.jaune, cours: color.bleu, certification: color.menthe, logiciel: color.rose } as const;

export const MAX_WIDTH = 640;
export const GUTTER = 20;
/** Largeur du site sur ordinateur, et seuil à partir duquel on l'utilise. */
export const SITE_WIDTH = 1120;
export const WIDE = 900;
export const isWeb = Platform.OS === 'web';
