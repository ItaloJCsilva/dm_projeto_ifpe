import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';

import { AppText, Badge, Button, Card } from '@/components/ui';
import { ContentMaxWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { haptics } from '../haptics';
import { formatPoints } from '../format';
import type { RankingEntry } from '../types';
import { RankingList } from '../components/ranking-list';

export interface HostFinishedProps {
  quizTitle: string;
  ranking: RankingEntry[];
  totalQuestions: number;
  onHome: () => void;
  onHostAgain: () => void;
}

export function HostFinished({
  quizTitle,
  ranking,
  totalQuestions,
  onHome,
  onHostAgain,
}: HostFinishedProps) {
  const colors = useTheme();
  const winner = ranking[0] ?? null;

  useEffect(() => {
    haptics.success();
  }, []);

  return (
    <View style={styles.container}>
      <Animated.View entering={FadeInDown.duration(300)} style={styles.heading}>
        <Badge label="FIM DE JOGO" tone="primary" />
        <AppText variant="display" style={styles.center}>
          Partida finalizada!
        </AppText>
        <AppText tone="secondary" style={styles.center}>
          {quizTitle} • {totalQuestions === 1 ? '1 pergunta' : `${totalQuestions} perguntas`}
        </AppText>
      </Animated.View>

      {winner ? (
        <Animated.View entering={ZoomIn.delay(120).duration(360).springify()}>
          <Card style={[styles.winnerCard, { borderColor: colors.accent, backgroundColor: colors.accentSoft }]}>
            <AppText variant="display" style={styles.center}>
              🏆
            </AppText>
            <AppText variant="caption" style={{ color: colors.accent, textAlign: 'center' }}>
              CAMPEÃO DA PARTIDA
            </AppText>
            <AppText variant="title" style={[styles.center, { color: colors.accent }]}>
              {winner.displayName}
            </AppText>
            <AppText variant="subtitle" style={[styles.center, { color: colors.accent }]}>
              {formatPoints(winner.score)} pts •{' '}
              {winner.correctAnswers === 1
                ? '1 acerto'
                : `${winner.correctAnswers} acertos`}
            </AppText>
          </Card>
        </Animated.View>
      ) : null}

      <Card>
        <View style={styles.cardHeader}>
          <AppText variant="subtitle">Ranking final</AppText>
          <Badge label={`${ranking.length} jogadores`} tone="neutral" />
        </View>
        <RankingList entries={ranking} emptyMessage="Nenhum jogador participou desta partida." />
      </Card>

      <Button title="Hospedar outro quiz" size="lg" onPress={onHostAgain} fullWidth />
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
  winnerCard: {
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
