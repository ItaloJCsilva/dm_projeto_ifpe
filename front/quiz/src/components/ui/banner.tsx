import { StyleSheet, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { AppText } from './app-text';

export type BannerTone = 'error' | 'success' | 'info';

export interface BannerProps {
  message: string;
  tone?: BannerTone;
}

export function Banner({ message, tone = 'error' }: BannerProps) {
  const colors = useTheme();

  const palettes: Record<BannerTone, { background: string; border: string; text: string }> = {
    error: {
      background: colors.dangerSoft,
      border: colors.danger,
      text: colors.danger,
    },
    success: {
      background: colors.successSoft,
      border: colors.success,
      text: colors.success,
    },
    info: {
      background: colors.primarySoft,
      border: colors.primary,
      text: colors.primary,
    },
  };

  const palette = palettes[tone];

  return (
    <View
      accessibilityRole="alert"
      style={[styles.banner, { backgroundColor: palette.background, borderColor: palette.border }]}>
      <AppText variant="caption" style={{ color: palette.text }}>
        {message}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  banner: {
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
  },
});
