import type { TextStyle } from 'react-native';

export const colors = {
  // 60% Primary & Recessed Backgrounds (Alabaster)
  bgPrimary: '#F6F3EC',
  bgRecessed: '#ECE8DF',
  bgSubtle: '#EFECE4',

  // 30% Ink & Hairline Structure
  inkPrimary: '#171614',
  inkMuted: '#5C5852',
  inkFaint: '#8A847B',

  borderHairline: 'rgba(23, 22, 20, 0.15)',
  borderStrong: '#171614',

  // 10% Single Burnt Orange Accent
  accent: '#B84014',
  accentPressed: '#9A330E',
  onAccent: '#F6F3EC',
  accentSubtle: 'rgba(184, 64, 20, 0.08)',

  overlay: 'rgba(23, 22, 20, 0.55)',
} as const;

export const fonts = {
  headingSemiBold: 'Archivo_600SemiBold',
  headingBold: 'Archivo_700Bold',
  bodyRegular: 'DMSans_400Regular',
  bodyMedium: 'DMSans_500Medium',
  bodyBold: 'DMSans_700Bold',
  monoRegular: 'IBMPlexMono_400Regular',
  monoMedium: 'IBMPlexMono_500Medium',
} as const;

export const typography = {
  display: {
    fontFamily: fonts.headingBold,
    fontSize: 28,
    lineHeight: 34,
    letterSpacing: -0.6,
    color: colors.inkPrimary,
  },
  h1: {
    fontFamily: fonts.headingBold,
    fontSize: 22,
    lineHeight: 28,
    letterSpacing: -0.4,
    color: colors.inkPrimary,
  },
  h2: {
    fontFamily: fonts.headingSemiBold,
    fontSize: 18,
    lineHeight: 24,
    letterSpacing: -0.3,
    color: colors.inkPrimary,
  },
  title: {
    fontFamily: fonts.headingSemiBold,
    fontSize: 16,
    lineHeight: 22,
    letterSpacing: -0.2,
    color: colors.inkPrimary,
  },
  body: {
    fontFamily: fonts.bodyRegular,
    fontSize: 15,
    lineHeight: 22,
    color: colors.inkPrimary,
  },
  bodyLg: {
    fontFamily: fonts.bodyRegular,
    fontSize: 16,
    lineHeight: 24,
    color: colors.inkPrimary,
  },
  bodyMedium: {
    fontFamily: fonts.bodyMedium,
    fontSize: 15,
    lineHeight: 22,
    color: colors.inkPrimary,
  },
  label: {
    fontFamily: fonts.bodyMedium,
    fontSize: 14,
    lineHeight: 20,
    color: colors.inkPrimary,
  },
  secondary: {
    fontFamily: fonts.bodyRegular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.inkMuted,
  },
  meta: {
    fontFamily: fonts.bodyRegular,
    fontSize: 13,
    lineHeight: 18,
    color: colors.inkMuted,
  },
  mono: {
    fontFamily: fonts.monoRegular,
    fontSize: 13,
    lineHeight: 18,
    fontVariant: ['tabular-nums'],
    color: colors.inkMuted,
  },
  monoStrong: {
    fontFamily: fonts.monoMedium,
    fontSize: 14,
    lineHeight: 20,
    fontVariant: ['tabular-nums'],
    color: colors.inkPrimary,
  },
  monoStat: {
    fontFamily: fonts.monoMedium,
    fontSize: 24,
    lineHeight: 28,
    fontVariant: ['tabular-nums'],
    color: colors.inkPrimary,
  },
} as const satisfies Record<string, TextStyle>;

export type TypographyVariant = keyof typeof typography;

export const spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  base: 16,
  screen: 20,
  lg: 24,
  xl: 32,
  xxl: 48,
} as const;

export const radius = {
  none: 0,
  sharp: 2,
} as const;

export const layout = {
  touchMin: 48,
  topBarHeight: 52,
  bottomBarHeight: 60,
  borderWidth: 1,
} as const;

