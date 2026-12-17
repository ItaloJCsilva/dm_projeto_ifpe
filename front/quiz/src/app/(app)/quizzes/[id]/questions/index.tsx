import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import {
  AppText,
  Badge,
  Banner,
  Button,
  Card,
  ConfirmDialog,
  Screen,
} from '@/components/ui';
import { ContentMaxWidth, Spacing } from '@/constants/theme';
import { useAuthStore } from '@/features/auth/store';
import { QuestionCard } from '@/features/quizzes/components/question-card';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/features/quizzes/components/state-views';
import { getQuestionCountLabel, getVisibilityLabel } from '@/features/quizzes/format';
import {
  useDeleteQuestion,
  useQuizDetail,
  useReorderQuestions,
} from '@/features/quizzes/hooks';
import type { Question } from '@/features/quizzes/types';
import { parsePositiveIntParam, sortQuestions } from '@/features/quizzes/utils';
import { getApiErrorMessage } from '@/lib/api/errors';

export default function QuestionsScreen() {
  const params = useLocalSearchParams<{ id: string; created?: string }>();
  const quizId = parsePositiveIntParam(params.id);
  const user = useAuthStore((state) => state.user);
  const query = useQuizDetail(quizId);
  const deleteQuestion = useDeleteQuestion(quizId ?? 0);
  const reorderQuestions = useReorderQuestions(quizId ?? 0);
  const [questionToDelete, setQuestionToDelete] = useState<Question | null>(null);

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
          <LoadingState message="Carregando perguntas..." />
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
            message="Você não tem permissão para gerenciar as perguntas deste quiz."
            onRetry={() => router.back()}
            retryLabel="Voltar"
          />
        </View>
      </Screen>
    );
  }

  const questions = sortQuestions(quiz.questions);
  const mutationError = deleteQuestion.error ?? reorderQuestions.error;

  function goToNewQuestion() {
    router.push({
      pathname: '/quizzes/[id]/questions/new',
      params: { id: String(quizId) },
    });
  }

  function goToEditQuiz() {
    router.push({
      pathname: '/quizzes/[id]/edit',
      params: { id: String(quizId) },
    });
  }

  function moveQuestion(index: number, direction: -1 | 1) {
    const targetIndex = index + direction;

    if (targetIndex < 0 || targetIndex >= questions.length) {
      return;
    }

    const ids = questions.map((question) => question.id);
    const currentId = ids[index];
    ids[index] = ids[targetIndex];
    ids[targetIndex] = currentId;

    reorderQuestions.mutate(ids);
  }

  function handleDeleteQuestion() {
    if (!questionToDelete) {
      return;
    }

    const questionId = questionToDelete.id;

    deleteQuestion.mutate(questionId, {
      onSuccess: () => setQuestionToDelete(null),
      onError: () => setQuestionToDelete(null),
    });
  }

  return (
    <Screen scroll edges={['bottom']} contentContainerStyle={styles.screenContent}>
      <View style={styles.container}>
        {params.created === '1' ? (
          <Banner
            message="Quiz criado com sucesso! Agora adicione as perguntas."
            tone="success"
          />
        ) : null}

        {mutationError ? (
          <Banner message={getApiErrorMessage(mutationError)} tone="error" />
        ) : null}

        <Card>
          <View style={styles.quizHeader}>
            <View style={styles.quizHeaderText}>
              <AppText variant="subtitle">{quiz.title}</AppText>
              <AppText tone={quiz.description ? 'secondary' : 'muted'} numberOfLines={3}>
                {quiz.description?.trim() ? quiz.description : 'Sem descrição.'}
              </AppText>
            </View>
            <Badge
              label={getVisibilityLabel(quiz.visibility)}
              tone={quiz.visibility === 'PUBLIC' ? 'success' : 'neutral'}
            />
          </View>

          <AppText variant="caption" tone="muted">
            {getQuestionCountLabel(quiz.questionCount)} • {quiz.totalPoints} pontos no
            total
          </AppText>

          <View style={styles.headerActions}>
            <Button
              title="Adicionar pergunta"
              onPress={goToNewQuestion}
              style={styles.headerAction}
            />
            <Button
              title="Editar quiz"
              variant="secondary"
              onPress={goToEditQuiz}
              style={styles.headerAction}
            />
          </View>
        </Card>

        {questions.length === 0 ? (
          <EmptyState
            title="Nenhuma pergunta ainda"
            message="Adicione a primeira pergunta para começar a montar seu quiz. Você pode escolher entre múltipla escolha e verdadeiro ou falso."
            actionLabel="Adicionar pergunta"
            onAction={goToNewQuestion}
          />
        ) : (
          <View style={styles.list}>
            {questions.map((question, index) => (
              <QuestionCard
                key={question.id}
                question={question}
                index={index}
                canMoveUp={index > 0}
                canMoveDown={index < questions.length - 1}
                reordering={reorderQuestions.isPending}
                deleting={
                  deleteQuestion.isPending && deleteQuestion.variables === question.id
                }
                onMoveUp={() => moveQuestion(index, -1)}
                onMoveDown={() => moveQuestion(index, 1)}
                onEdit={() =>
                  router.push({
                    pathname: '/quizzes/[id]/questions/[questionId]',
                    params: { id: String(quizId), questionId: String(question.id) },
                  })
                }
                onDelete={() => setQuestionToDelete(question)}
              />
            ))}
          </View>
        )}
      </View>

      <ConfirmDialog
        visible={questionToDelete !== null}
        title="Excluir pergunta"
        message="Tem certeza que deseja excluir esta pergunta? As posições das demais perguntas serão reorganizadas e a ação não pode ser desfeita."
        confirmLabel="Excluir"
        destructive
        loading={deleteQuestion.isPending}
        onCancel={() => setQuestionToDelete(null)}
        onConfirm={handleDeleteQuestion}
      />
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
  quizHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: Spacing.md,
  },
  quizHeaderText: {
    flex: 1,
    gap: Spacing.xs,
  },
  headerActions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  headerAction: {
    flex: 1,
  },
  list: {
    gap: Spacing.md,
  },
});
