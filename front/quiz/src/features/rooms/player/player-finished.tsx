import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';

import { AppText, Badge, Button, Card } from '@/components/ui';
import { ContentMaxWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { haptics } from '../haptics';
import { formatPoints, getOrdinalLabel } from '../format';
import type { RankingEntry } from '../types';
import { RankingList } from '../components/ranking-list';

export interface PlayerFinishedProps {
  quizTitle: string;
  ranking: RankingEntry[];
  yourParticipantId: number | null;
  onHome: () => void;
  onJoinAnother: () => void;
}

function getPlaceEmoji(rank: number): string {
  if (rank === 1) {
    return '🥇';
  }

  if (rank === 2) {
    return '🥈';
  }

  if (rank === 3) {
    return '🥉';
  }

  return '🎯';
}

export function PlayerFinished({
  quizTitle,
  ranking,
  yourParticipantId,
  onHome,
  onJoinAnother,
}: PlayerFinishedProps) {
  const colors = useTheme();
  const mine = ranking.find((entry) => entry.participantId === yourParticipantId) ?? null;
  const isChampion = mine?.rank === 1;

  useEffect(() => {
    haptics.success();
  }, []);

  return (
    <View style={styles.container}>
      <Animated.View entering={FadeInDown.duration(300)} style={styles.heading}>
        <Badge label="FIM DE JOGO" tone="primary" />
        <AppText variant="display" style={styles.center}>
          {isChampion ? 'Você venceu!' : 'Partida finalizada!'}
        </AppText>
        <AppText tone="secondary" style={styles.center}>
          {quizTitle}
        </AppText>
      </Animated.View>

      {mine ? (
        <Animated.View entering={ZoomIn.delay(100).duration(340).springify()}>
          <Card
            style={[
              styles.placeCard,
              {
                borderColor: isChampion ? colors.accent : colors.primary,
                backgroundColor: isChampion ? colors.accentSoft : colors.primarySoft,
              },
            ]}>
            <AppText variant="display" style={styles.center}>
              {getPlaceEmoji(mine.rank)}
            </AppText>
            <AppText
              variant="caption"
              style={{ color: isChampion ? colors.accent : colors.primary }}>
              SUA COLOCAÇÃO
            </AppText>
            <AppText
              variant="display"
              style={{ color: isChampion ? colors.accent : colors.primary }}>
              {getOrdinalLabel(mine.rank)}
            </AppText>
            <AppText variant="subtitle">
              {formatPoints(mine.score)} pts •{' '}
              {mine.correctAnswers === 1 ? '1 acerto' : `${mine.correctAnswers} acertos`}
            </AppText>
          </Card>
        </Animated.View>
      ) : null}

      <Card>
        <View style={styles.cardHeader}>
          <AppText variant="subtitle">Ranking final</AppText>
          <Badge label={`${ranking.length} jogadores`} tone="neutral" />
        </View>
        <RankingList
          entries={ranking}
          highlightParticipantId={yourParticipantId}
          emptyMessage="Nenhum jogador participou desta partida."
        />
      </Card>

      <Button title="Entrar em outra sala" size="lg" onPress={onJoinAnother} fullWidth />
      <Button title="Voltar ao início" variant="secondary" onPress={onHome} fullWidth />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    width: '100%',
    maxWidth: ContentMaxWidth,
    alignSelf: 'center',
    gap: Spacing.lg,
  },
  heading: {
    alignItems: 'center',
    gap: Spacing.xs,
  },
  center: {
    textAlign: 'center',
  },
  placeCard: {
    alignItems: 'center',
    paddingVertical: Spacing.xl,
    borderRadius: Radius.xl,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
});
