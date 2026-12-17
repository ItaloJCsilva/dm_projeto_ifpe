import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown, ZoomIn } from 'react-native-reanimated';

import { AppText, Badge, Banner, Card } from '@/components/ui';
import { ContentMaxWidth, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { formatPoints, formatRank } from '../format';
import type { GameQuestion, QuestionResult, RankingEntry } from '../types';
import { GameOptionTile } from '../components/game-option-tile';
import { RankingList } from '../components/ranking-list';

export interface PlayerResultProps {
  question: GameQuestion;
  result: QuestionResult;
  ranking: RankingEntry[];
  yourParticipantId: number | null;
  totalQuestions: number;
}

export function PlayerResult({
  question,
  result,
  ranking,
  yourParticipantId,
  totalQuestions,
}: PlayerResultProps) {
  const colors = useTheme();
  const mine = result.results.find((entry) => entry.participantId === yourParticipantId);
  const answered = mine?.answered ?? false;
  const correct = mine?.correct ?? false;
  const isLastQuestion = result.questionIndex + 1 >= totalQuestions;

  return (
    <View style={styles.container}>
      <Animated.View entering={FadeInDown.duration(280)} style={styles.heading}>
        <Badge label={`Pergunta ${result.questionIndex + 1} de ${totalQuestions}`} tone="primary" />
        <AppText variant="title" style={styles.center}>
          {question.text}
        </AppText>
      </Animated.View>

      {correct ? (
        <Banner
          message={`Você acertou! +${formatPoints(mine?.pointsEarned ?? 0)} pts`}
          tone="success"
        />
      ) : answered ? (
        <Banner message="Não foi dessa vez. A resposta correta está destacada." tone="error" />
      ) : (
        <Banner message="Você não respondeu a esta pergunta a tempo." tone="info" />
      )}

      {answered ? (
        <Animated.View entering={ZoomIn.delay(100).duration(280).springify()}>
          <Card
            style={[
              styles.pointsCard,
              {
                borderColor: correct ? colors.success : colors.border,
                backgroundColor: correct ? colors.successSoft : colors.surface,
              },
            ]}>
            <View style={styles.pointsBlock}>
              <AppText variant="caption" tone="muted">
                NESTA PERGUNTA
              </AppText>
              <AppText
                variant="display"
                style={{ color: correct ? colors.success : colors.textSecondary }}>
                +{formatPoints(mine?.pointsEarned ?? 0)}
              </AppText>
            </View>

            <View style={styles.pointsBlock}>
              <AppText variant="caption" tone="muted">
                TOTAL
              </AppText>
              <AppText variant="subtitle">{formatPoints(mine?.totalScore ?? 0)} pts</AppText>
            </View>

            <View style={styles.pointsBlock}>
              <AppText variant="caption" tone="muted">
                POSIÇÃO
              </AppText>
              <AppText variant="subtitle">{formatRank(mine?.rank ?? 0)}</AppText>
            </View>
          </Card>
        </Animated.View>
      ) : null}

      <View style={styles.optionsGrid}>
        {question.options.map((option, index) => {
          const isCorrect = option.id === result.correctOptionId;
          const isWrong = !isCorrect && mine?.selectedOptionId === option.id;
          const muted = !isCorrect && !isWrong;

          return (
            <GameOptionTile
              key={option.id}
              option={option}
              index={index}
              correct={isCorrect}
              wrong={isWrong}
              muted={muted}
              count={
                result.answerDistribution.find((entry) => entry.optionId === option.id)?.count ?? 0
              }
            />
          );
        })}
      </View>

      <Card>
        <View style={styles.cardHeader}>
          <AppText variant="subtitle">Top 5</AppText>
          <Badge label={`${result.totalAnswered} respostas`} tone="neutral" />
        </View>
        <RankingList entries={ranking} highlightParticipantId={yourParticipantId} limit={5} />
      </Card>

      <AppText variant="caption" tone="muted" style={styles.center}>
        {isLastQuestion
          ? 'Calculando o ranking final...'
          : 'A próxima pergunta começa em instantes. Fique atento!'}
      </AppText>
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
  pointsCard: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.md,
  },
  pointsBlock: {
    flex: 1,
    alignItems: 'center',
    gap: 2,
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
});
