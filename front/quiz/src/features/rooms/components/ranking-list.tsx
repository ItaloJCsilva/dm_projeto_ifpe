import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AppText } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatPoints, formatRank } from '../format';
import type { RankingEntry } from '../types';

export interface RankingListProps {
  entries: RankingEntry[];
  highlightParticipantId?: number | null;
  limit?: number;
  emptyMessage?: string;
}

function getPodiumColor(rank: number): { background: string; text: string } | null {
  if (rank === 1) {
    return { background: '#F6C344', text: '#3B2A00' };
  }

  if (rank === 2) {
    return { background: '#C9D0DD', text: '#26303D' };
  }

  if (rank === 3) {
    return { background: '#D9955C', text: '#3A1F08' };
  }

  return null;
}

export function RankingList({
  entries,
  highlightParticipantId = null,
  limit,
  emptyMessage = 'O ranking aparece após a primeira pergunta.',
}: RankingListProps) {
  const colors = useTheme();
  const visibleEntries = typeof limit === 'number' ? entries.slice(0, limit) : entries;

  if (visibleEntries.length === 0) {
    return (
      <AppText tone="muted" style={styles.empty}>
        {emptyMessage}
      </AppText>
    );
  }

  return (
    <View style={styles.list}>
      {visibleEntries.map((entry, index) => {
        const isYou = entry.participantId === highlightParticipantId;
        const podium = getPodiumColor(entry.rank);

        return (
          <Animated.View
            key={entry.participantId}
            entering={FadeInDown.delay(Math.min(index, 10) * 55).duration(260)}
            style={[
              styles.row,
              {
                backgroundColor: isYou ? colors.primarySoft : colors.surfaceMuted,
                borderColor: isYou ? colors.primary : 'transparent',
              },
            ]}>
            <View
              style={[
                styles.rankBadge,
                {
                  backgroundColor: podium?.background ?? colors.surface,
                },
              ]}>
              <AppText
                variant="label"
                style={{ color: podium?.text ?? colors.textSecondary }}>
                {formatRank(entry.rank)}
              </AppText>
            </View>

            <View style={styles.info}>
              <AppText variant="bodyStrong" numberOfLines={1}>
                {entry.displayName}
                {isYou ? ' (você)' : ''}
              </AppText>
              <AppText variant="caption" tone="muted">
                {entry.correctAnswers === 1
                  ? '1 acerto'
                  : `${entry.correctAnswers} acertos`}
                {entry.guest ? ' • Convidado' : ''}
              </AppText>
            </View>

            <View style={styles.score}>
              <AppText variant="bodyStrong">{formatPoints(entry.score)}</AppText>
              <AppText variant="caption" tone="muted">
                pts
              </AppText>
            </View>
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
    padding: Spacing.sm,
    paddingRight: Spacing.md,
    borderWidth: 1,
    borderRadius: Radius.md,
  },
  rankBadge: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: Radius.full,
  },
  info: {
    flex: 1,
    gap: 2,
  },
  score: {
    alignItems: 'flex-end',
  },
  empty: {
    paddingVertical: Spacing.md,
    textAlign: 'center',
  },
});
