/**
 * Design tokens do QuizArena.
 * Cores semânticas para tema claro e escuro, espaçamentos, raios e tipografia.
 */

import { Platform } from 'react-native';

export const Colors = {
  light: {
    background: '#F6F6FB',
    surface: '#FFFFFF',
    surfaceMuted: '#EFEFF6',
    text: '#151522',
    textSecondary: '#58586D',
    textMuted: '#85859B',
    border: '#E2E2EE',
    primary: '#5B3DF5',
    primaryPressed: '#482DD6',
    onPrimary: '#FFFFFF',
    primarySoft: '#ECE7FE',
    accent: '#B45309',
    accentSoft: '#FEF3C7',
    success: '#15803D',
    successSoft: '#DCFCE7',
    danger: '#DC2626',
    dangerSoft: '#FEE2E2',
  },
  dark: {
    background: '#0B0B13',
    surface: '#15151F',
    surfaceMuted: '#1F1F2D',
    text: '#F4F4FA',
    textSecondary: '#A9A9BF',
    textMuted: '#808098',
    border: '#2A2A3B',
    primary: '#8B7BFF',
    primaryPressed: '#7664F0',
    onPrimary: '#0B0B13',
    primarySoft: '#26214A',
    accent: '#FBBF24',
    accentSoft: '#3B2A0A',
    success: '#4ADE80',
    successSoft: '#12301F',
    danger: '#F87171',
    dangerSoft: '#3A1515',
  },
} as const;

export type ThemeColors = typeof Colors.light;
export type ThemeColor = keyof ThemeColors;

export const Spacing = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  xxl: 32,
  xxxl: 48,
} as const;

export const Radius = {
  sm: 8,
  md: 12,
  lg: 16,
  xl: 24,
  full: 999,
} as const;

export const Typography = {
  display: { fontSize: 32, lineHeight: 38, fontWeight: '800' },
  title: { fontSize: 24, lineHeight: 30, fontWeight: '700' },
  subtitle: { fontSize: 18, lineHeight: 24, fontWeight: '700' },
  body: { fontSize: 16, lineHeight: 24, fontWeight: '400' },
  bodyStrong: { fontSize: 16, lineHeight: 24, fontWeight: '600' },
  label: { fontSize: 14, lineHeight: 20, fontWeight: '600' },
  caption: { fontSize: 13, lineHeight: 18, fontWeight: '500' },
  button: { fontSize: 16, lineHeight: 20, fontWeight: '700' },
  mono: { fontSize: 12, lineHeight: 18, fontWeight: '500' },
} as const;

export const Fonts = Platform.select({
  ios: {
    mono: 'ui-monospace',
  },
  default: {
    mono: 'monospace',
  },
  web: {
    mono: 'monospace',
  },
});

export const ContentMaxWidth = 560;
