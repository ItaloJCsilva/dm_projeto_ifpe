import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withDelay,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

function Dot({ delay, color }: { delay: number; color: string }) {
  const opacity = useSharedValue(0.25);

  useEffect(() => {
    opacity.value = withRepeat(
      withSequence(
        withDelay(delay, withTiming(1, { duration: 380 })),
        withTiming(0.25, { duration: 380 }),
      ),
      -1,
      false,
    );

    return () => cancelAnimation(opacity);
  }, [delay, opacity]);

  const style = useAnimatedStyle(() => ({ opacity: opacity.value }));

  return <Animated.View style={[styles.dot, { backgroundColor: color }, style]} />;
}

export interface WaitingIndicatorProps {
  message: string;
}

export function WaitingIndicator({ message }: WaitingIndicatorProps) {
  const colors = useTheme();

  return (
    <View style={styles.container}>
      <View style={styles.dots}>
        <Dot delay={0} color={colors.primary} />
        <Dot delay={180} color={colors.primary} />
        <Dot delay={360} color={colors.primary} />
      </View>
      <AppText tone="secondary" style={styles.message}>
        {message}
      </AppText>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.xl,
  },
  dots: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  dot: {
    width: 12,
    height: 12,
    borderRadius: Radius.full,
  },
  message: {
    textAlign: 'center',
  },
});
