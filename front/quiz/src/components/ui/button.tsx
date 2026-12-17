import {
  ActivityIndicator,
  Pressable,
  StyleSheet,
  type StyleProp,
  type ViewStyle,
} from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { AppText } from './app-text';

export type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';
export type ButtonSize = 'md' | 'lg';

export interface ButtonProps {
  title: string;
  onPress: () => void;
  variant?: ButtonVariant;
  size?: ButtonSize;
  loading?: boolean;
  disabled?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
  accessibilityLabel?: string;
}

export function Button({
  title,
  onPress,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  fullWidth = false,
  style,
  accessibilityLabel,
}: ButtonProps) {
  const colors = useTheme();
  const isDisabled = disabled || loading;

  const palettes: Record<
    ButtonVariant,
    { background: string; pressedBackground: string; border: string; text: string }
  > = {
    primary: {
      background: colors.primary,
      pressedBackground: colors.primaryPressed,
      border: colors.primary,
      text: colors.onPrimary,
    },
    secondary: {
      background: colors.surface,
      pressedBackground: colors.surfaceMuted,
      border: colors.border,
      text: colors.text,
    },
    ghost: {
      background: 'transparent',
      pressedBackground: colors.primarySoft,
      border: 'transparent',
      text: colors.primary,
    },
    danger: {
      background: colors.dangerSoft,
      pressedBackground: colors.surfaceMuted,
      border: colors.dangerSoft,
      text: colors.danger,
    },
  };

  const palette = palettes[variant];

  return (
    <Pressable
      onPress={onPress}
      disabled={isDisabled}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel ?? title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
      style={({ pressed }) => [
        styles.base,
        size === 'lg' ? styles.sizeLg : styles.sizeMd,
        fullWidth && styles.fullWidth,
        {
          backgroundColor: pressed ? palette.pressedBackground : palette.background,
          borderColor: palette.border,
          opacity: isDisabled ? 0.55 : 1,
        },
        style,
      ]}>
      {loading ? (
        <ActivityIndicator color={palette.text} size="small" />
      ) : (
        <AppText variant="button" style={{ color: palette.text }}>
          {title}
        </AppText>
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  base: {
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.md,
    borderWidth: 1,
    paddingHorizontal: Spacing.lg,
  },
  sizeMd: {
    minHeight: 46,
  },
  sizeLg: {
    minHeight: 54,
  },
  fullWidth: {
    alignSelf: 'stretch',
  },
});
