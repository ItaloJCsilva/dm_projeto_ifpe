import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, LinearTransition } from 'react-native-reanimated';

import { AppText, Avatar } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatPoints } from '../format';
import type { RoomParticipant } from '../types';

export interface PlayerListProps {
  players: RoomParticipant[];
  yourParticipantId?: number | null;
  showScore?: boolean;
  emptyMessage?: string;
}

export function PlayerList({
  players,
  yourParticipantId = null,
  showScore = false,
  emptyMessage = 'Nenhum jogador conectado ainda.',
}: PlayerListProps) {
  const colors = useTheme();

  if (players.length === 0) {
    return (
      <AppText tone="muted" style={styles.empty}>
        {emptyMessage}
      </AppText>
    );
  }

  return (
    <View style={styles.list}>
      {players.map((player, index) => {
        const isYou = player.id === yourParticipantId;

        return (
          <Animated.View
            key={player.id}
            entering={FadeInDown.delay(Math.min(index, 10) * 40).duration(240)}
            layout={LinearTransition.duration(220)}
            style={[
              styles.row,
              {
                backgroundColor: isYou ? colors.primarySoft : colors.surfaceMuted,
                borderColor: isYou ? colors.primary : 'transparent',
              },
            ]}>
            <Avatar name={player.displayName} size={36} />

            <View style={styles.info}>
              <AppText variant="bodyStrong" numberOfLines={1}>
                {player.displayName}
                {isYou ? ' (você)' : ''}
              </AppText>
              <View style={styles.metaRow}>
                <View
                  style={[
                    styles.statusDot,
                    {
                      backgroundColor: player.connected ? colors.success : colors.textMuted,
                    },
                  ]}
                />
                <AppText variant="caption" tone="muted">
                  {player.connected ? 'Conectado' : 'Desconectado'}
                  {player.guest ? ' • Convidado' : ''}
                </AppText>
              </View>
            </View>

            {showScore ? (
              <View style={styles.score}>
                <AppText variant="bodyStrong">{formatPoints(player.score)}</AppText>
                <AppText variant="caption" tone="muted">
                  pts
                </AppText>
              </View>
            ) : null}
          </Animated.View>
        );
      })}
    </View>
  );
}

const styles = StyleSheet.create({
  list: {
    gap: Spacing.sm,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingHorizontal: Spacing.md,
    paddingVertical: Spacing.sm,
    borderWidth: 1,
    borderRadius: Radius.md,
  },
  info: {
    flex: 1,
    gap: 2,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.xs,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: Radius.full,
  },
  score: {
    alignItems: 'flex-end',
  },
  empty: {
    paddingVertical: Spacing.md,
    textAlign: 'center',
  },
});
