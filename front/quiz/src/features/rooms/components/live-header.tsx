import { Pressable, StyleSheet, View } from 'react-native';

import { AppText, Badge, type BadgeTone } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatPin } from '../format';
import type { RoomStatus } from '../types';

export interface LiveHeaderProps {
  pin: string;
  quizTitle: string | null;
  status: RoomStatus | null;
  progressLabel?: string | null;
  onExit: () => void;
}

function getStatusBadge(status: RoomStatus | null): { label: string; tone: BadgeTone } {
  switch (status) {
    case 'LOBBY':
      return { label: 'Lobby', tone: 'neutral' };
    case 'QUESTION_ACTIVE':
      return { label: 'Ao vivo', tone: 'success' };
    case 'QUESTION_RESULT':
      return { label: 'Resultado', tone: 'accent' };
    case 'FINISHED':
      return { label: 'Finalizada', tone: 'primary' };
    case 'CANCELLED':
      return { label: 'Cancelada', tone: 'neutral' };
    default:
      return { label: 'Conectando', tone: 'neutral' };
  }
}

export function LiveHeader({
  pin,
  quizTitle,
  status,
  progressLabel,
  onExit,
}: LiveHeaderProps) {
  const colors = useTheme();
  const badge = getStatusBadge(status);

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <Pressable
          onPress={onExit}
          hitSlop={8}
          accessibilityRole="button"
          accessibilityLabel="Sair da partida"
          style={({ pressed }) => [styles.exitButton, pressed && styles.exitButtonPressed]}>
          <AppText variant="label" tone="primary">
            ‹ Sair
          </AppText>
        </Pressable>

        <View
          style={[
            styles.pinPill,
            { backgroundColor: colors.surfaceMuted, borderColor: colors.border },
          ]}>
          <AppText variant="mono" tone="secondary">
            PIN {formatPin(pin)}
          </AppText>
        </View>

        <Badge label={badge.label} tone={badge.tone} />
      </View>

      {quizTitle ? (
        <View style={styles.titleRow}>
          <View style={styles.titleText}>
            <AppText variant="subtitle" numberOfLines={1}>
              {quizTitle}
            </AppText>
            {progressLabel ? (
              <AppText variant="caption" tone="muted">
                {progressLabel}
              </AppText>
            ) : null}
          </View>
        </View>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: Spacing.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  exitButton: {
    paddingVertical: Spacing.xs,
    paddingRight: Spacing.sm,
  },
  exitButtonPressed: {
    opacity: 0.6,
  },
  pinPill: {
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.xs,
    borderWidth: 1,
    borderRadius: Radius.full,
  },
  titleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
  },
  titleText: {
    flex: 1,
    gap: 2,
  },
});
