import { useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, {
  Easing,
  cancelAnimation,
  useAnimatedStyle,
  useSharedValue,
  withRepeat,
  withSequence,
  withTiming,
} from 'react-native-reanimated';

import { AppText } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';

export interface CountdownBarProps {
  endsAt: string | null;
  serverOffsetMs: number;
  totalMs: number;
  active: boolean;
}

function getRemainingMs(target: number, serverOffsetMs: number): number {
  return Math.max(0, target - (Date.now() + serverOffsetMs));
}

export function CountdownBar({ endsAt, serverOffsetMs, totalMs, active }: CountdownBarProps) {
  const colors = useTheme();
  const target = endsAt ? Date.parse(endsAt) : null;
  const total = Math.max(1, totalMs);
  const [seconds, setSeconds] = useState(0);
  const progress = useSharedValue(1);
  const pulse = useSharedValue(1);

  useEffect(() => {
    if (!active || target === null) {
      cancelAnimation(progress);
      progress.value = 0;
      return;
    }

    const tick = () => {
      const remaining = getRemainingMs(target, serverOffsetMs);
      const nextSeconds = Math.max(0, Math.ceil(remaining / 1000));

      setSeconds((current) => (current === nextSeconds ? current : nextSeconds));
      progress.value = withTiming(Math.min(1, remaining / total), {
        duration: 120,
        easing: Easing.linear,
      });
    };

    tick();
    const interval = setInterval(tick, 100);

    return () => clearInterval(interval);
  }, [active, target, serverOffsetMs, total, progress]);

  const urgent = active && seconds > 0 && seconds <= 5;

  useEffect(() => {
    if (urgent) {
      pulse.value = withRepeat(
        withSequence(
          withTiming(1.1, { duration: 280, easing: Easing.out(Easing.quad) }),
          withTiming(1, { duration: 280, easing: Easing.in(Easing.quad) }),
        ),
        -1,
        false,
      );
    } else {
      cancelAnimation(pulse);
      pulse.value = withTiming(1, { duration: 150 });
    }

    return () => cancelAnimation(pulse);
  }, [urgent, pulse]);

  const fillStyle = useAnimatedStyle(() => ({
    width: `${Math.max(0, Math.min(1, progress.value)) * 100}%`,
  }));

  const pulseStyle = useAnimatedStyle(() => ({
    transform: [{ scale: pulse.value }],
  }));

  const barColor = urgent ? colors.danger : seconds <= 10 ? colors.accent : colors.primary;
  const pillBackground = urgent
    ? colors.dangerSoft
    : seconds <= 10
      ? colors.accentSoft
      : colors.primarySoft;
  const pillText = urgent ? colors.danger : seconds <= 10 ? colors.accent : colors.primary;

  return (
    <View
      style={styles.container}
      accessible
      accessibilityLabel={active ? `${seconds} segundos restantes` : 'Tempo encerrado'}>
      <View style={styles.labelRow}>
        <AppText variant="caption" tone="muted">
          TEMPO RESTANTE
        </AppText>
        <Animated.View
          style={[
            styles.secondsPill,
            { backgroundColor: pillBackground },
            active ? pulseStyle : undefined,
          ]}>
          <AppText variant="label" style={{ color: pillText }}>
            {active ? `${seconds}s` : '—'}
          </AppText>
        </Animated.View>
      </View>

      <View style={[styles.track, { backgroundColor: colors.surfaceMuted }]}>
        <Animated.View
          style={[styles.fill, { backgroundColor: barColor }, active ? fillStyle : undefined]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.xs,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  secondsPill: {
    minWidth: 48,
    alignItems: 'center',
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.full,
  },
  track: {
    height: 10,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
    borderRadius: Radius.full,
  },
});
