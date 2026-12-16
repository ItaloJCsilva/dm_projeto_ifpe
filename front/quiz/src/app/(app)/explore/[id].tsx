import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText, Badge, Button, Card, Screen } from '@/components/ui';
import { ContentMaxWidth, Spacing } from '@/constants/theme';
import { useAuthStore } from '@/features/auth/store';
import { QuestionCard } from '@/features/quizzes/components/question-card';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/features/quizzes/components/state-views';
import {
  getQuestionCountLabel,
  getVisibilityLabel,
} from '@/features/quizzes/format';
import { useQuizDetail } from '@/features/quizzes/hooks';
import type { Question } from '@/features/quizzes/types';
import { parsePositiveIntParam, sortQuestions } from '@/features/quizzes/utils';
import { getApiErrorMessage } from '@/lib/api/errors';
import { formatDate } from '@/lib/format';

export default function ExploreQuizDetailScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const quizId = parsePositiveIntParam(params.id);
  const user = useAuthStore((state) => state.user);
  const query = useQuizDetail(quizId);

  if (quizId === null) {
    return (
      <Screen edges={['bottom']} contentContainerStyle={styles.screenContent}>
        <View style={styles.container}>
          <ErrorState
            message="Quiz inválido."
            onRetry={() => router.back()}
            retryLabel="Voltar"
          />
        </View>
      </Screen>
    );
  }

  if (query.isLoading) {
    return (
      <Screen edges={['bottom']} contentContainerStyle={styles.screenContent}>
        <View style={styles.container}>
          <LoadingState message="Carregando quiz..." />
        </View>
      </Screen>
    );
  }

  if (query.isError || !query.data) {
    return (
      <Screen edges={['bottom']} contentContainerStyle={styles.screenContent}>
        <View style={styles.container}>
          <ErrorState
            message={getApiErrorMessage(query.error)}
            onRetry={() => {
              void query.refetch();
            }}
            retrying={query.isFetching}
          />
        </View>
      </Screen>
    );
  }

  const quiz = query.data;
  const isOwner = user?.id === quiz.ownerId;
  const questions: Question[] = sortQuestions(quiz.questions);

  return (
    <Screen scroll edges={['bottom']} contentContainerStyle={styles.screenContent}>
      <View style={styles.container}>
        <Card>
          <View style={styles.badges}>
            <Badge
              label={getVisibilityLabel(quiz.visibility)}
              tone={quiz.visibility === 'PUBLIC' ? 'success' : 'neutral'}
            />
            <Badge label={getQuestionCountLabel(quiz.questionCount)} tone="primary" />
            {isOwner ? <Badge label="Seu quiz" tone="accent" /> : null}
          </View>

          <View style={styles.titleBlock}>
            <AppText variant="title">{quiz.title}</AppText>
            <AppText tone={quiz.description ? 'secondary' : 'muted'}>
              {quiz.description?.trim() ? quiz.description : 'Sem descrição.'}
            </AppText>
          </View>

          <View style={styles.metaBlock}>
            <AppText variant="caption" tone="muted">
              Criado por @{quiz.ownerUsername} • Atualizado em {formatDate(quiz.updatedAt)}
            </AppText>
            <AppText variant="caption" tone="muted">
              {quiz.totalPoints} pontos no total
            </AppText>
          </View>

          {isOwner ? (
            <Button
              title="Abrir editor de perguntas"
              onPress={() =>
                router.push({
                  pathname: '/quizzes/[id]/questions',
                  params: { id: String(quiz.id) },
                })
              }
              fullWidth
            />
          ) : null}
        </Card>

        <View style={styles.sectionHeader}>
          <AppText variant="subtitle">Perguntas</AppText>
          <AppText variant="caption" tone="secondary">
            {getQuestionCountLabel(questions.length)}
          </AppText>
        </View>

        {questions.length === 0 ? (
          <EmptyState
            title="Nenhuma pergunta"
            message="Este quiz ainda não possui perguntas cadastradas."
          />
        ) : (
          <View style={styles.list}>
            {questions.map((question, index) => (
              <QuestionCard key={question.id} question={question} index={index} readOnly />
            ))}
          </View>
        )}
      </View>
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
  },
  container: {
    width: '100%',
    maxWidth: ContentMaxWidth,
    alignSelf: 'center',
    gap: Spacing.lg,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  titleBlock: {
    gap: Spacing.xs,
  },
  metaBlock: {
    gap: Spacing.xs,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  list: {
    gap: Spacing.md,
  },
});
