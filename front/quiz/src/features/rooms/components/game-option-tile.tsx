import { Pressable, StyleSheet, View } from 'react-native';
import Animated, {
  FadeInDown,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
} from 'react-native-reanimated';

import { AppText } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { getOptionPalette, OPTION_LETTERS } from '../constants';
import type { GameOption } from '../types';

export interface GameOptionTileProps {
  option: GameOption;
  index: number;
  selected?: boolean;
  correct?: boolean;
  wrong?: boolean;
  muted?: boolean;
  disabled?: boolean;
  count?: number;
  onPress?: () => void;
}

export function GameOptionTile({
  option,
  index,
  selected = false,
  correct = false,
  wrong = false,
  muted = false,
  disabled = false,
  count,
  onPress,
}: GameOptionTileProps) {
  const palette = getOptionPalette(index);
  const scale = useSharedValue(1);
  const isPressable = Boolean(onPress) && !disabled;
  const letter = OPTION_LETTERS[index % OPTION_LETTERS.length];

  const scaleStyle = useAnimatedStyle(() => ({
    transform: [{ scale: scale.value }],
  }));

  const borderColor = correct ? '#FFFFFF' : selected ? '#FFFFFF' : 'rgba(255, 255, 255, 0.28)';
  const borderWidth = correct || selected ? 3 : 1.5;

  return (
    <Animated.View
      entering={FadeInDown.delay(index * 70).duration(300)}
      style={[styles.wrapper, scaleStyle]}>
      <Pressable
        disabled={!isPressable}
        onPress={onPress}
        onPressIn={() => {
          if (isPressable) {
            scale.set(withSpring(0.97, { damping: 18, stiffness: 320 }));
          }
        }}
        onPressOut={() => {
          scale.set(withSpring(1, { damping: 18, stiffness: 320 }));
        }}
        accessibilityRole={isPressable ? 'button' : undefined}
        accessibilityLabel={`Alternativa ${letter}: ${option.text}`}
        accessibilityState={{ disabled: disabled || !isPressable, selected }}>
        <View
          style={[
            styles.tile,
            {
              backgroundColor: palette.background,
              borderColor,
              borderWidth,
              opacity: muted ? 0.35 : disabled && !selected && !correct ? 0.72 : 1,
            },
          ]}>
          <View style={styles.tileHeader}>
            <View style={styles.letterBadge}>
              <AppText variant="label" style={[styles.letter, { color: palette.text }]}>
                {letter}
              </AppText>
            </View>

            {correct ? (
              <View style={styles.stateBadge}>
                <AppText variant="label" style={styles.stateBadgeText}>
                  ✓
                </AppText>
              </View>
            ) : wrong ? (
              <View style={styles.stateBadge}>
                <AppText variant="label" style={styles.stateBadgeText}>
                  ✕
                </AppText>
              </View>
            ) : selected ? (
              <View style={styles.selectedBadge}>
                <AppText variant="caption" style={[styles.selectedBadgeText, { color: palette.text }]}>
                  Sua resposta
                </AppText>
              </View>
            ) : null}
          </View>

          <AppText style={[styles.optionText, { color: palette.text }]} numberOfLines={4}>
            {option.text}
          </AppText>

          {count !== undefined ? (
            <View style={styles.footerRow}>
              <View style={styles.countPill}>
                <AppText variant="caption" style={[styles.countText, { color: palette.text }]}>
                  {count === 1 ? '1 resposta' : `${count} respostas`}
                </AppText>
              </View>
            </View>
          ) : null}
        </View>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    flexBasis: '47%',
    flexGrow: 1,
    minWidth: 140,
  },
  tile: {
    minHeight: 104,
    justifyContent: 'space-between',
    gap: Spacing.sm,
    padding: Spacing.md,
    borderRadius: Radius.lg,
  },
  tileHeader: {
    minHeight: 26,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  letterBadge: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.sm,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
  letter: {
    fontWeight: '800',
  },
  optionText: {
    fontSize: 17,
    lineHeight: 23,
    fontWeight: '700',
  },
  stateBadge: {
    width: 28,
    height: 28,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.full,
    backgroundColor: '#FFFFFF',
  },
  stateBadgeText: {
    color: '#151522',
    fontWeight: '800',
  },
  selectedBadge: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(255, 255, 255, 0.22)',
  },
  selectedBadgeText: {
    fontWeight: '700',
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
  },
  countPill: {
    paddingHorizontal: Spacing.sm,
    paddingVertical: 2,
    borderRadius: Radius.full,
    backgroundColor: 'rgba(0, 0, 0, 0.22)',
  },
  countText: {
    fontWeight: '700',
  },
});
