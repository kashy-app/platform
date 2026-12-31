import { BricolageGrotesque_700Bold } from '@expo-google-fonts/bricolage-grotesque/700Bold';
import { BricolageGrotesque_800ExtraBold } from '@expo-google-fonts/bricolage-grotesque/800ExtraBold';
import { Figtree_500Medium } from '@expo-google-fonts/figtree/500Medium';
import { Figtree_700Bold } from '@expo-google-fonts/figtree/700Bold';

/** Archivos a cargar con `useFonts`; las claves son los `fontFamily` del tema. */
export const fontAssets = {
  BricolageGrotesque_700Bold,
  BricolageGrotesque_800ExtraBold,
  Figtree_500Medium,
  Figtree_700Bold,
};

export const fontFamily = {
  displayBold: 'BricolageGrotesque_700Bold',
  displayExtraBold: 'BricolageGrotesque_800ExtraBold',
  textMedium: 'Figtree_500Medium',
  textBold: 'Figtree_700Bold',
} as const satisfies Record<string, keyof typeof fontAssets>;
