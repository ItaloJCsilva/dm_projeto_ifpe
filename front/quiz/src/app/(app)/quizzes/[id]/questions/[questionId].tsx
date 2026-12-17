import { router, useLocalSearchParams } from 'expo-router';
import { StyleSheet, View } from 'react-native';

import { AppText, Card, Screen } from '@/components/ui';
import { ContentMaxWidth, Spacing } from '@/constants/theme';
import { useAuthStore } from '@/features/auth/store';
import { QuestionForm } from '@/features/quizzes/components/question-form';
import { ErrorState, LoadingState } from '@/features/quizzes/components/state-views';
import { useQuizDetail } from '@/features/quizzes/hooks';
import { parsePositiveIntParam } from '@/features/quizzes/utils';
import { getApiErrorMessage } from '@/lib/api/errors';

export default function EditQuestionScreen() {
  const params = useLocalSearchParams<{ id: string; questionId: string }>();
  const quizId = parsePositiveIntParam(params.id);
  const questionId = parsePositiveIntParam(params.questionId);
  const user = useAuthStore((state) => state.user);
  const query = useQuizDetail(quizId);

  if (quizId === null || questionId === null) {
    return (
      <Screen edges={['bottom']} contentContainerStyle={styles.screenContent}>
        <View style={styles.container}>
          <ErrorState
            message="Pergunta inválida."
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
          <LoadingState message="Carregando pergunta..." />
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

  if (user?.id !== quiz.ownerId) {
    return (
      <Screen edges={['bottom']} contentContainerStyle={styles.screenContent}>
        <View style={styles.container}>
          <ErrorState
            message="Você não tem permissão para editar as perguntas deste quiz."
            onRetry={() => router.back()}
            retryLabel="Voltar"
          />
        </View>
      </Screen>
    );
  }

  const question = quiz.questions.find((item) => item.id === questionId);

  if (!question) {
    return (
      <Screen edges={['bottom']} contentContainerStyle={styles.screenContent}>
        <View style={styles.container}>
          <ErrorState
            message="Pergunta não encontrada neste quiz."
            onRetry={() => router.back()}
            retryLabel="Voltar"
          />
        </View>
      </Screen>
    );
  }

  return (
    <Screen scroll edges={['bottom']} contentContainerStyle={styles.screenContent}>
      <View style={styles.container}>
        <View style={styles.heading}>
          <AppText variant="subtitle">{quiz.title}</AppText>
          <AppText tone="secondary">
            Atualize o enunciado, o tipo, o tempo limite, a pontuação e as alternativas
            da pergunta.
          </AppText>
        </View>

        <Card style={styles.card}>
          <QuestionForm
            quizId={quiz.id}
            question={question}
            onSaved={() => {
              router.back();
            }}
          />
        </Card>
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
  heading: {
    gap: Spacing.xs,
  },
  card: {
    padding: Spacing.xl,
  },
});
