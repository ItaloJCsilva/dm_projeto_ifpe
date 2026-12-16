import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AppText, Badge, Button, Card } from '@/components/ui';
import { ContentMaxWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { CountdownBar } from '../live/use-countdown';
import { haptics } from '../haptics';
import type { GameQuestion } from '../types';
import { GameOptionTile } from '../components/game-option-tile';

export interface HostQuestionProps {
  question: GameQuestion;
  endsAt: string | null;
  serverOffsetMs: number;
  answeredCount: number;
  participantCount: number;
  endingQuestion: boolean;
  onEndQuestion: () => void;
  onFinish: () => void;
}

export function HostQuestion({
  question,
  endsAt,
  serverOffsetMs,
  answeredCount,
  participantCount,
  endingQuestion,
  onEndQuestion,
  onFinish,
}: HostQuestionProps) {
  const colors = useTheme();
  const answeredRatio =
    participantCount > 0 ? Math.min(1, answeredCount / participantCount) : 0;

  useEffect(() => {
    haptics.tap();
  }, [question.id]);

  return (
    <View style={styles.container}>
      <Animated.View entering={FadeInDown.duration(280)} style={styles.topRow}>
        <Badge label={`Pergunta ${question.index + 1} de ${question.totalQuestions}`} tone="primary" />
        <Badge label={`${question.points} pts`} tone="accent" />
        <Badge label={question.type === 'TRUE_FALSE' ? 'V ou F' : 'Múltipla escolha'} tone="neutral" />
      </Animated.View>

      <CountdownBar
        endsAt={endsAt}
        serverOffsetMs={serverOffsetMs}
        totalMs={question.timeLimitSeconds * 1000}
        active
      />

      <Animated.View entering={FadeInDown.delay(60).duration(300)}>
        <Card style={styles.questionCard}>
          <AppText variant="title" style={styles.questionText}>
            {question.text}
          </AppText>
        </Card>
      </Animated.View>

      <View style={styles.optionsGrid}>
        {question.options.map((option, index) => (
          <GameOptionTile key={option.id} option={option} index={index} />
        ))}
      </View>

      <Card>
        <View style={styles.answersHeader}>
          <AppText variant="bodyStrong">Respostas recebidas</AppText>
          <AppText variant="label" tone="primary">
            {answeredCount} de {participantCount}
          </AppText>
        </View>

        <View style={[styles.progressTrack, { backgroundColor: colors.surfaceMuted }]}>
          <View
            style={[
              styles.progressFill,
              { backgroundColor: colors.primary, width: `${answeredRatio * 100}%` },
            ]}
          />
        </View>

        <AppText variant="caption" tone="muted" style={styles.center}>
          A pergunta termina automaticamente quando o tempo acaba ou todos respondem.
        </AppText>

        <Button
          title="Encerrar pergunta agora"
          variant="secondary"
          onPress={onEndQuestion}
          loading={endingQuestion}
          fullWidth
        />
        <Button title="Finalizar partida" variant="danger" onPress={onFinish} fullWidth />
      </Card>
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
  topRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  questionCard: {
    paddingVertical: Spacing.xl,
  },
  questionText: {
    textAlign: 'center',
    fontSize: 26,
    lineHeight: 33,
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  answersHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  progressTrack: {
    height: 8,
    borderRadius: Radius.full,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    borderRadius: Radius.full,
  },
  center: {
    textAlign: 'center',
  },
});
