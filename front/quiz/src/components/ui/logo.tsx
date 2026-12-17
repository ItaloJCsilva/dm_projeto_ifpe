import { StyleSheet, View } from 'react-native';

import { useTheme } from '@/hooks/use-theme';
import { AppText } from './app-text';

export interface BrandMarkProps {
  size?: number;
}

export function BrandMark({ size = 40 }: BrandMarkProps) {
  const colors = useTheme();

  return (
    <View
      style={[
        styles.mark,
        {
          width: size,
          height: size,
          borderRadius: size * 0.28,
          backgroundColor: colors.primary,
        },
      ]}>
      <AppText
        style={[
          styles.letter,
          { fontSize: size * 0.5, lineHeight: size * 0.64, color: colors.onPrimary },
        ]}>
        Q
      </AppText>
      <View
        style={[
          styles.dot,
          {
            width: size * 0.22,
            height: size * 0.22,
            borderRadius: size,
            backgroundColor: colors.accent,
            right: size * 0.14,
            bottom: size * 0.14,
          },
        ]}
      />
    </View>
  );
}

export function Logo({ size = 40 }: BrandMarkProps) {
  return (
    <View style={styles.logoRow}>
      <BrandMark size={size} />
      <AppText variant="title" style={{ fontSize: size * 0.55, lineHeight: size * 0.68 }}>
        QuizArena
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  mark: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  letter: {
    fontWeight: '900',
  },
  dot: {
    position: 'absolute',
  },
  logoRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
});
