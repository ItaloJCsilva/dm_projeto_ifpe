import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppText,
  Banner,
  Button,
  Card,
  ConfirmDialog,
  Screen,
} from '@/components/ui';
import { ContentMaxWidth, Spacing } from '@/constants/theme';
import { useAuthStore } from '@/features/auth/store';
import { QuizForm } from '@/features/quizzes/components/quiz-form';
import { ErrorState, LoadingState } from '@/features/quizzes/components/state-views';
import { getQuestionCountLabel, getVisibilityLabel } from '@/features/quizzes/format';
import { useDeleteQuiz, useQuizDetail } from '@/features/quizzes/hooks';
import { parsePositiveIntParam } from '@/features/quizzes/utils';
import { getApiErrorMessage } from '@/lib/api/errors';

export default function EditQuizScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const quizId = parsePositiveIntParam(params.id);
  const user = useAuthStore((state) => state.user);
  const query = useQuizDetail(quizId);
  const deleteQuiz = useDeleteQuiz();
  const [confirmDelete, setConfirmDelete] = useState(false);

  if (quizId === null) {
    return (
      <Screen edges={['bottom']} contentContainerStyle={styles.stateScreenContent}>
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
      <Screen edges={['bottom']} contentContainerStyle={styles.stateScreenContent}>
        <View style={styles.container}>
          <LoadingState message="Carregando quiz..." />
        </View>
      </Screen>
    );
  }

  if (query.isError || !query.data) {
    return (
      <Screen edges={['bottom']} contentContainerStyle={styles.stateScreenContent}>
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
      <Screen edges={['bottom']} contentContainerStyle={styles.stateScreenContent}>
        <View style={styles.container}>
          <ErrorState
            message="Você não tem permissão para editar este quiz."
            onRetry={() => router.back()}
            retryLabel="Voltar"
          />
        </View>
      </Screen>
    );
  }

  function handleDelete() {
    deleteQuiz.mutate(quiz.id, {
      onSuccess: () => {
        setConfirmDelete(false);
        router.dismissTo('/quizzes');
      },
      onError: () => {
        setConfirmDelete(false);
      },
    });
  }

  return (
    <Screen scroll edges={['bottom']} contentContainerStyle={styles.screenContent}>
      <View style={styles.container}>
        <View style={styles.heading}>
          <View style={styles.badgeRow}>
            <AppText variant="caption" tone="primary">
              {getVisibilityLabel(quiz.visibility).toUpperCase()} •{' '}
              {getQuestionCountLabel(quiz.questionCount).toUpperCase()}
            </AppText>
          </View>
          <AppText variant="subtitle">Informações do quiz</AppText>
          <AppText tone="secondary">
            Atualize título, descrição ou visibilidade. As perguntas são gerenciadas em
            uma tela separada.
          </AppText>
        </View>

        <Card style={styles.formCard}>
          <QuizForm
            mode="edit"
            quizId={quiz.id}
            initialValues={{
              title: quiz.title,
              description: quiz.description ?? '',
              visibility: quiz.visibility,
            }}
          />
        </Card>

        <Card>
          <AppText variant="subtitle">Perguntas</AppText>
          <AppText tone="secondary">
            {getQuestionCountLabel(quiz.questionCount)} • {quiz.totalPoints} pontos no
            total.
          </AppText>
          <Button
            title="Abrir editor de perguntas"
            variant="secondary"
            onPress={() =>
              router.push({
                pathname: '/quizzes/[id]/questions',
                params: { id: String(quiz.id) },
              })
            }
            fullWidth
          />
        </Card>

        <Card>
          <AppText variant="subtitle">Excluir quiz</AppText>
          <AppText tone="secondary">
            Esta ação remove o quiz, todas as perguntas e alternativas. Não é possível
            desfazer.
          </AppText>
          {deleteQuiz.isError ? (
            <Banner message={getApiErrorMessage(deleteQuiz.error)} tone="error" />
          ) : null}
          <Button
            title="Excluir quiz"
            variant="danger"
            onPress={() => setConfirmDelete(true)}
            fullWidth
          />
        </Card>
      </View>

      <ConfirmDialog
        visible={confirmDelete}
        title="Excluir quiz"
        message={`Tem certeza que deseja excluir "${quiz.title}"? Todas as perguntas e alternativas serão removidas.`}
        confirmLabel="Excluir"
        destructive
        loading={deleteQuiz.isPending}
        onCancel={() => setConfirmDelete(false)}
        onConfirm={handleDelete}
      />
    </Screen>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
  },
  stateScreenContent: {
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
  badgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  formCard: {
    padding: Spacing.xl,
  },
});
