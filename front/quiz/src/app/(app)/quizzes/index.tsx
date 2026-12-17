import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import {
  AppText,
  Banner,
  Button,
  Screen,
  SegmentedControl,
  TextField,
  type SegmentedOption,
} from '@/components/ui';
import { ContentMaxWidth, Spacing } from '@/constants/theme';
import { useCreateRoom } from '@/features/rooms/hooks';
import { Pagination } from '@/features/quizzes/components/pagination';
import { QuizCard } from '@/features/quizzes/components/quiz-card';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/features/quizzes/components/state-views';
import { useMyQuizzes } from '@/features/quizzes/hooks';
import type { QuizVisibility } from '@/features/quizzes/types';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useTheme } from '@/hooks/use-theme';
import { getApiErrorMessage } from '@/lib/api/errors';

const PAGE_SIZE = 10;

type VisibilityFilter = 'ALL' | QuizVisibility;

const FILTER_OPTIONS: SegmentedOption<VisibilityFilter>[] = [
  { label: 'Todos', value: 'ALL' },
  { label: 'Públicos', value: 'PUBLIC' },
  { label: 'Privados', value: 'PRIVATE' },
];

export default function MyQuizzesScreen() {
  const colors = useTheme();
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 400);
  const [visibilityFilter, setVisibilityFilter] = useState<VisibilityFilter>('ALL');
  const [page, setPage] = useState(0);
  const createRoom = useCreateRoom();
  const [hostingQuizId, setHostingQuizId] = useState<number | null>(null);

  const trimmedSearch = debouncedSearch.trim();

  const query = useMyQuizzes({
    search: trimmedSearch || undefined,
    visibility: visibilityFilter === 'ALL' ? undefined : visibilityFilter,
    page,
    size: PAGE_SIZE,
    sort: 'updatedAt',
    direction: 'desc',
  });

  const hasActiveFilters = search.trim().length > 0 || visibilityFilter !== 'ALL';

  function clearFilters() {
    setSearch('');
    setVisibilityFilter('ALL');
    setPage(0);
  }

  function goToNewQuiz() {
    router.push('/quizzes/new');
  }

  function handleHost(quizId: number) {
    setHostingQuizId(quizId);
    createRoom.reset();
    createRoom.mutate(
      { quizId },
      {
        onSuccess: (room) => {
          setHostingQuizId(null);
          router.push({
            pathname: '/host/[pin]',
            params: { pin: room.pin },
          });
        },
        onError: () => {
          setHostingQuizId(null);
        },
      },
    );
  }

  return (
    <Screen scroll edges={['bottom']} contentContainerStyle={styles.screenContent}>
      <View style={styles.container}>
        <View style={styles.intro}>
          <AppText tone="secondary">
            Crie, edite e organize as perguntas dos seus quizzes.
          </AppText>
          <Button
            title="Criar novo quiz"
            onPress={goToNewQuiz}
            size="lg"
            fullWidth
          />
        </View>

        <TextField
          label="Buscar"
          placeholder="Título ou descrição"
          value={search}
          onChangeText={(text) => {
            setSearch(text);
            setPage(0);
          }}
          autoCapitalize="none"
          autoCorrect={false}
          returnKeyType="search"
        />

        {createRoom.isError ? (
          <Banner message={getApiErrorMessage(createRoom.error)} tone="error" />
        ) : null}

        <SegmentedControl
          label="Visibilidade"
          value={visibilityFilter}
          options={FILTER_OPTIONS}
          onChange={(value) => {
            setVisibilityFilter(value);
            setPage(0);
          }}
        />

        {query.isError ? (
          <ErrorState
            message={getApiErrorMessage(query.error)}
            onRetry={() => {
              void query.refetch();
            }}
            retrying={query.isFetching}
          />
        ) : null}

        {query.isLoading ? <LoadingState message="Carregando seus quizzes..." /> : null}

        {query.data ? (
          <>
            {query.data.totalElements > 0 ? (
              <View style={styles.summaryRow}>
                <AppText variant="caption" tone="muted">
                  {query.data.totalElements === 1
                    ? '1 quiz encontrado'
                    : `${query.data.totalElements} quizzes encontrados`}
                </AppText>
                {query.isFetching ? (
                  <ActivityIndicator size="small" color={colors.primary} />
                ) : null}
              </View>
            ) : null}

            {query.data.content.length === 0 ? (
              query.data.page > 0 ? (
                <EmptyState
                  title="Página sem resultados"
                  message="Esta página ficou vazia. Volte para a primeira página para ver seus quizzes."
                  actionLabel="Ir para a primeira página"
                  onAction={() => setPage(0)}
                />
              ) : hasActiveFilters ? (
                <EmptyState
                  title="Nenhum quiz encontrado"
                  message="Nenhum quiz corresponde à busca ou ao filtro de visibilidade selecionado."
                  actionLabel="Limpar filtros"
                  onAction={clearFilters}
                  secondaryActionLabel="Criar novo quiz"
                  onSecondaryAction={goToNewQuiz}
                />
              ) : (
                <EmptyState
                  title="Você ainda não criou quizzes"
                  message="Crie seu primeiro quiz e monte as perguntas para jogar com a turma."
                  actionLabel="Criar novo quiz"
                  onAction={goToNewQuiz}
                />
              )
            ) : (
              <View style={styles.list}>
                {query.data.content.map((quiz) => (
                  <QuizCard
                    key={quiz.id}
                    mode="mine"
                    quiz={quiz}
                    onOpenQuestions={() =>
                      router.push({
                        pathname: '/quizzes/[id]/questions',
                        params: { id: String(quiz.id) },
                      })
                    }
                    onEdit={() =>
                      router.push({
                        pathname: '/quizzes/[id]/edit',
                        params: { id: String(quiz.id) },
                      })
                    }
                    onOpenReport={() =>
                      router.push({
                        pathname: '/quizzes/[id]/report',
                        params: { id: String(quiz.id) },
                      })
                    }
                    onHost={() => handleHost(quiz.id)}
                    hosting={createRoom.isPending && hostingQuizId === quiz.id}
                  />
                ))}
              </View>
            )}

            <Pagination
              page={query.data.page}
              totalPages={query.data.totalPages}
              first={query.data.first}
              last={query.data.last}
              loading={query.isFetching}
              onPrevious={() => setPage((current) => Math.max(0, current - 1))}
              onNext={() => setPage((current) => current + 1)}
            />
          </>
        ) : null}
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
  intro: {
    gap: Spacing.md,
  },
  summaryRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  list: {
    gap: Spacing.md,
  },
});
