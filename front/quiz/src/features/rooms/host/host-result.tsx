import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';

import { AppText, Badge, Button, Card } from '@/components/ui';
import { ContentMaxWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { haptics } from '../haptics';
import type { GameQuestion, QuestionResult, RankingEntry } from '../types';
import { GameOptionTile } from '../components/game-option-tile';
import { RankingList } from '../components/ranking-list';

export interface HostResultProps {
  question: GameQuestion;
  result: QuestionResult;
  ranking: RankingEntry[];
  totalQuestions: number;
  advancing: boolean;
  onNext: () => void;
  onFinish: () => void;
}

export function HostResult({
  question,
  result,
  ranking,
  totalQuestions,
  advancing,
  onNext,
  onFinish,
}: HostResultProps) {
  const colors = useTheme();
  const isLastQuestion = result.questionIndex + 1 >= totalQuestions;
  const correctOption = question.options.find((option) => option.id === result.correctOptionId);
  const correctCount =
    result.answerDistribution.find((entry) => entry.optionId === result.correctOptionId)?.count ?? 0;
  const correctRatio = result.totalAnswered > 0 ? correctCount / result.totalAnswered : 0;

  useEffect(() => {
    haptics.success();
  }, [result.questionId]);

  return (
    <View style={styles.container}>
      <Animated.View entering={FadeInDown.duration(280)} style={styles.heading}>
        <Badge label={`Resultado • Pergunta ${result.questionIndex + 1}`} tone="accent" />
        <AppText variant="title" style={styles.center}>
          {question.text}
        </AppText>
        <Animated.View entering={ZoomIn.delay(120).duration(260)} style={styles.correctBox}>
          <AppText variant="caption" tone="muted">
            RESPOSTA CORRETA
          </AppText>
          <AppText variant="subtitle" tone="success" style={styles.center}>
            {correctOption ? correctOption.text : `Alternativa ${result.correctOptionPosition + 1}`}
          </AppText>
        </Animated.View>
      </Animated.View>

      <View style={styles.optionsGrid}>
        {question.options.map((option, index) => (
          <GameOptionTile
            key={option.id}
            option={option}
            index={index}
            correct={option.id === result.correctOptionId}
            count={
              result.answerDistribution.find((entry) => entry.optionId === option.id)?.count ?? 0
            }
          />
        ))}
      </View>

      <View style={styles.statsRow}>
        <Card style={styles.statCard}>
          <AppText variant="title">
            {result.totalAnswered}/{result.totalPlayers}
          </AppText>
          <AppText variant="caption" tone="muted">
            responderam
          </AppText>
        </Card>

        <Card style={styles.statCard}>
          <AppText variant="title">{Math.round(correctRatio * 100)}%</AppText>
          <AppText variant="caption" tone="muted">
            acertaram
          </AppText>
        </Card>

        <Card style={styles.statCard}>
          <AppText variant="title">{correctCount}</AppText>
          <AppText variant="caption" tone="muted">
            {correctCount === 1 ? 'acerto' : 'acertos'}
          </AppText>
        </Card>
      </View>

      <Card>
        <View style={styles.cardHeader}>
          <AppText variant="subtitle">Ranking parcial</AppText>
          <Badge label="Top 5" tone="neutral" />
        </View>
        <RankingList entries={ranking} limit={5} />
      </Card>

      <View style={[styles.timerHint, { borderColor: colors.border }]}>
        <AppText variant="caption" tone="muted" style={styles.center}>
          {isLastQuestion
            ? 'O ranking final será exibido automaticamente em instantes.'
            : 'A próxima pergunta começa automaticamente em instantes.'}
        </AppText>
      </View>

      <Button
        title={isLastQuestion ? 'Ver ranking final' : 'Avançar agora'}
        size="lg"
        onPress={onNext}
        loading={advancing}
        fullWidth
      />
      <Button title="Finalizar partida" variant="danger" onPress={onFinish} fullWidth />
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
    gap: Spacing.sm,
  },
  center: {
    textAlign: 'center',
  },
  correctBox: {
    alignItems: 'center',
    gap: 2,
    paddingVertical: Spacing.sm,
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  statsRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  statCard: {
    flex: 1,
    alignItems: 'center',
    gap: 0,
    paddingVertical: Spacing.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  timerHint: {
    paddingVertical: Spacing.sm,
    paddingHorizontal: Spacing.md,
    borderWidth: 1,
    borderRadius: 12,
  },
});
