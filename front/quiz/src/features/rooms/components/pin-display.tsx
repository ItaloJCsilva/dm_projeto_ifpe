import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AppText } from '@/components/ui';
import { Fonts, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export interface PinDisplayProps {
  pin: string;
}

export function PinDisplay({ pin }: PinDisplayProps) {
  const colors = useTheme();
  const digits = pin.split('');

  return (
    <View
      style={styles.row}
      accessible
      accessibilityLabel={`PIN da sala: ${digits.join(' ')}`}>
      {digits.map((digit, index) => (
        <Animated.View
          key={`${digit}-${index}`}
          entering={FadeInDown.delay(index * 55).duration(260).springify()}
          style={[
            styles.digitBox,
            { backgroundColor: colors.surface, borderColor: colors.border },
          ]}>
          <AppText style={[styles.digit, { color: colors.text }]}>{digit}</AppText>
        </Animated.View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    justifyContent: 'center',
    gap: Spacing.xs,
  },
  digitBox: {
    flex: 1,
    maxWidth: 54,
    minHeight: 62,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
    borderRadius: Radius.md,
  },
  digit: {
    fontFamily: Fonts?.mono,
    fontSize: 30,
    lineHeight: 38,
    fontWeight: '800',
  },
});
