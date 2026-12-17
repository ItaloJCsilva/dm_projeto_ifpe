import { Pressable, StyleSheet, View } from 'react-native';

import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { AppText } from './app-text';

export interface SegmentedOption<T extends string> {
  label: string;
  value: T;
}

export interface SegmentedControlProps<T extends string> {
  label?: string;
  options: SegmentedOption<T>[];
  value: T;
  onChange: (value: T) => void;
  error?: string;
  hint?: string;
  disabled?: boolean;
}

export function SegmentedControl<T extends string>({
  label,
  options,
  value,
  onChange,
  error,
  hint,
  disabled = false,
}: SegmentedControlProps<T>) {
  const colors = useTheme();

  return (
    <View style={styles.container}>
      {label ? (
        <AppText variant="label" tone="secondary">
          {label}
        </AppText>
      ) : null}

      <View
        style={[
          styles.track,
          { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
          disabled && styles.disabled,
        ]}>
        {options.map((option) => {
          const selected = option.value === value;

          return (
            <Pressable
              key={option.value}
              disabled={disabled}
              onPress={() => onChange(option.value)}
              accessibilityRole="radio"
              accessibilityLabel={option.label}
              accessibilityState={{ selected, disabled }}
              style={({ pressed }) => [
                styles.segment,
                {
                  backgroundColor: selected
                    ? colors.primary
                    : pressed
                      ? colors.surface
                      : 'transparent',
                },
              ]}>
              <AppText
                variant="label"
                style={[
                  styles.segmentLabel,
                  { color: selected ? colors.onPrimary : colors.textSecondary },
                ]}>
                {option.label}
              </AppText>
            </Pressable>
          );
        })}
      </View>

      {error ? (
        <AppText variant="caption" tone="danger">
          {error}
        </AppText>
      ) : hint ? (
        <AppText variant="caption" tone="muted">
          {hint}
        </AppText>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.xs,
  },
  track: {
    flexDirection: 'row',
    gap: Spacing.xs,
    padding: Spacing.xs,
    borderWidth: 1,
    borderRadius: Radius.md,
  },
  disabled: {
    opacity: 0.6,
  },
  segment: {
    flex: 1,
    minHeight: 42,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.xs,
    borderRadius: Radius.sm,
  },
  segmentLabel: {
    textAlign: 'center',
  },
});
