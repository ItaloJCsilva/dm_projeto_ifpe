import { useEffect } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated, { FadeInDown } from 'react-native-reanimated';

import { AppText, Badge, Banner, Card } from '@/components/ui';
import { ContentMaxWidth, Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import { CountdownBar } from '../live/use-countdown';
import { haptics } from '../haptics';
import type { GameQuestion, PlayerAnswer } from '../types';
import { GameOptionTile } from '../components/game-option-tile';

export interface PlayerQuestionProps {
  question: GameQuestion;
  endsAt: string | null;
  serverOffsetMs: number;
  yourAnswer: PlayerAnswer | null;
  pendingOptionId: number | null;
  answeredCount: number;
  participantCount: number;
  answerEnabled: boolean;
  onAnswer: (optionId: number) => void;
}

export function PlayerQuestion({
  question,
  endsAt,
  serverOffsetMs,
  yourAnswer,
  pendingOptionId,
  answeredCount,
  participantCount,
  answerEnabled,
  onAnswer,
}: PlayerQuestionProps) {
  const colors = useTheme();
  const answered = yourAnswer?.questionId === question.id;
  const selectedOptionId = answered
    ? yourAnswer?.selectedOptionId ?? null
    : pendingOptionId;
  const canAnswer = answerEnabled && !answered && pendingOptionId === null;

  useEffect(() => {
    if (!endsAt) {
      return;
    }

    const remaining = Date.parse(endsAt) - (Date.now() + serverOffsetMs);

    if (remaining <= 0) {
      return;
    }

    const timeout = setTimeout(() => {
      haptics.warning();
    }, Math.max(0, remaining - 5_000));

    return () => clearTimeout(timeout);
  }, [endsAt, serverOffsetMs, question.id]);

  return (
    <View style={styles.container}>
      <Animated.View entering={FadeInDown.duration(280)} style={styles.topRow}>
        <Badge
          label={`Pergunta ${question.index + 1} de ${question.totalQuestions}`}
          tone="primary"
        />
        <Badge label={`${question.points} pts`} tone="accent" />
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

      {answered ? (
        <Banner message="Resposta enviada! Aguarde o resultado..." tone="success" />
      ) : pendingOptionId !== null ? (
        <Banner message="Enviando sua resposta..." tone="info" />
      ) : !answerEnabled ? (
        <Banner message="Sem conexão. Aguardando reconectar para responder." tone="info" />
      ) : null}

      <View style={styles.optionsGrid}>
        {question.options.map((option, index) => (
          <GameOptionTile
            key={option.id}
            option={option}
            index={index}
            selected={selectedOptionId === option.id}
            muted={answered && selectedOptionId !== option.id}
            disabled={!canAnswer}
            onPress={
              canAnswer
                ? () => {
                    haptics.tap();
                    onAnswer(option.id);
                  }
                : undefined
            }
          />
        ))}
      </View>

      <Card style={styles.footerCard}>
        <View style={styles.footerRow}>
          <AppText variant="caption" tone="muted">
            {answeredCount} de {participantCount} já responderam
          </AppText>
          <View style={[styles.dot, { backgroundColor: colors.success }]} />
        </View>

        <View style={[styles.progressTrack, { backgroundColor: colors.surfaceMuted }]}>
          <View
            style={[
              styles.progressFill,
              {
                backgroundColor: colors.success,
                width: `${
                  participantCount > 0
                    ? Math.min(100, (answeredCount / participantCount) * 100)
                    : 0
                }%`,
              },
            ]}
          />
        </View>

        <AppText variant="caption" tone="muted" style={styles.center}>
          Você só pode responder uma vez por pergunta.
        </AppText>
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
    fontSize: 25,
    lineHeight: 32,
  },
  optionsGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  footerCard: {
    gap: Spacing.sm,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: Radius.full,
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
