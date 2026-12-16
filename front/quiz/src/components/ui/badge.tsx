import { StyleSheet, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { AppText } from './app-text';

export type BadgeTone = 'primary' | 'success' | 'neutral' | 'accent';

export interface BadgeProps {
  label: string;
  tone?: BadgeTone;
}

export function Badge({ label, tone = 'neutral' }: BadgeProps) {
  const colors = useTheme();

  const palettes: Record<BadgeTone, { background: string; text: string }> = {
    primary: { background: colors.primarySoft, text: colors.primary },
    success: { background: colors.successSoft, text: colors.success },
    neutral: { background: colors.surfaceMuted, text: colors.textSecondary },
    accent: { background: colors.accentSoft, text: colors.accent },
  };

  const palette = palettes[tone];

  return (
    <View style={[styles.badge, { backgroundColor: palette.background }]}>
      <AppText variant="caption" style={{ color: palette.text }}>
        {label}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  badge: {
    alignSelf: 'flex-start',
    borderRadius: Radius.full,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
  },
});
