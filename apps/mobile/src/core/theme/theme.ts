import { ITEM_STATUS, type ItemStatus } from '@kashy/shared';

import { fontFamily } from './fonts';

// Valores del diseño high-fi de Kashy en Penpot.
const palette = {
  surfaceBackground: '#F2F6F4',
  surfaceWhite: '#FFFFFF',
  surfaceSoft: '#EDF4F0',
  borderLine: '#DDE7E1',
  borderControl: '#7C958A',
  primary900: '#0B4A3A',
  primary700: '#0F6B4A',
  primary500: '#2C6B59',
  primary200: '#B9DCCB',
  textInk: '#10271F',
  textMuted: '#566A61',
  accentMango: '#FFC933',
  accentMangoSoft: 'rgba(255, 201, 51, 0.35)',
  stateDanger: '#B8323F',
  stateScrim: 'rgba(6, 21, 15, 0.6)',
};

const itemStatus = {
  [ITEM_STATUS.PENDING]: { fill: palette.surfaceWhite, border: palette.borderControl },
  [ITEM_STATUS.PURCHASED]: { fill: palette.primary700, bar: palette.primary500 },
  [ITEM_STATUS.UNAVAILABLE]: { fill: palette.surfaceSoft, bar: palette.borderControl },
  [ITEM_STATUS.DEFERRED]: { fill: palette.accentMangoSoft, bar: palette.accentMango },
} satisfies Record<ItemStatus, { fill: string; border?: string; bar?: string }>;

const textStyle = (family: string, fontSize: number) => ({
  fontFamily: family,
  fontSize,
  lineHeight: fontSize * 1.2,
  letterSpacing: 0,
});

export const theme = {
  colors: {
    background: palette.surfaceBackground,
    card: palette.surfaceWhite,
    surfaceSoft: palette.surfaceSoft,
    border: palette.borderLine,
    borderControl: palette.borderControl,
    headerBackground: palette.primary900,
    headerText: palette.surfaceWhite,
    headerTextSecondary: palette.primary200,
    chipActive: palette.primary900,
    primary: palette.primary700,
    text: palette.textInk,
    textMuted: palette.textMuted,
    accent: palette.accentMango,
    itemStatus,
    budgetWarning: palette.accentMango,
    budgetExceeded: palette.stateDanger,
    delete: palette.stateDanger,
    error: palette.stateDanger,
    scrim: palette.stateScrim,
  },
  typography: {
    display: textStyle(fontFamily.displayExtraBold, 52),
    amountXl: textStyle(fontFamily.displayExtraBold, 36),
    rate: textStyle(fontFamily.displayExtraBold, 26),
    title: textStyle(fontFamily.displayExtraBold, 22),
    price: textStyle(fontFamily.displayExtraBold, 21),
    bodyStrong: textStyle(fontFamily.displayBold, 16),
    button: textStyle(fontFamily.displayBold, 16),
    label: textStyle(fontFamily.displayBold, 14),
    body: textStyle(fontFamily.textMedium, 14),
    secondary: textStyle(fontFamily.textMedium, 13),
    actionLink: textStyle(fontFamily.textBold, 13),
    caption: textStyle(fontFamily.textMedium, 12),
  },
  spacing: { xs: 4, sm: 8, md: 12, lg: 16, xl: 20, xxl: 24 },
  radius: { chip: 10, iconButton: 12, card: 14, button: 14, input: 14, banner: 14, sheet: 20 },
  shadows: {
    floating: '0px 6px 18px rgba(11, 42, 31, 0.16)',
    button: '0px 4px 12px rgba(11, 42, 31, 0.24)',
    modal: '0px 16px 40px rgba(11, 42, 31, 0.28)',
    bottomSheet: '0px -8px 30px rgba(11, 42, 31, 0.2)',
  },
  sizes: {
    buttonHeight: 48,
    iconButton: 44,
    inputHeight: 52,
    chipHeight: 34,
    chipPaddingHorizontal: 16,
    tabBarHeight: 72,
  },
} as const;
