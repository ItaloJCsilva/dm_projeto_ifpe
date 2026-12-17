import { router } from 'expo-router';
import { useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';

import { AppText, Screen, TextField } from '@/components/ui';
import { ContentMaxWidth, Spacing } from '@/constants/theme';
import { useAuthStore } from '@/features/auth/store';
import { Pagination } from '@/features/quizzes/components/pagination';
import { QuizCard } from '@/features/quizzes/components/quiz-card';
import {
  EmptyState,
  ErrorState,
  LoadingState,
} from '@/features/quizzes/components/state-views';
import { usePublicQuizzes } from '@/features/quizzes/hooks';
import { useDebouncedValue } from '@/hooks/use-debounced-value';
import { useTheme } from '@/hooks/use-theme';
import { getApiErrorMessage } from '@/lib/api/errors';

const PAGE_SIZE = 10;

export default function ExploreScreen() {
  const colors = useTheme();
  const user = useAuthStore((state) => state.user);
  const [search, setSearch] = useState('');
  const debouncedSearch = useDebouncedValue(search, 400);
  const [page, setPage] = useState(0);

  const trimmedSearch = debouncedSearch.trim();

  const query = usePublicQuizzes({
    search: trimmedSearch || undefined,
    page,
    size: PAGE_SIZE,
    sort: 'createdAt',
    direction: 'desc',
  });

  const hasSearch = search.trim().length > 0;

  return (
    <Screen scroll edges={['bottom']} contentContainerStyle={styles.screenContent}>
      <View style={styles.container}>
        <AppText tone="secondary">
          Descubra quizzes públicos criados pela comunidade e veja as perguntas de cada
          um.
        </AppText>

        <TextField
          label="Buscar quizzes públicos"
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

        {query.isError ? (
          <ErrorState
            message={getApiErrorMessage(query.error)}
            onRetry={() => {
              void query.refetch();
            }}
            retrying={query.isFetching}
          />
        ) : null}

        {query.isLoading ? <LoadingState message="Buscando quizzes públicos..." /> : null}

        {query.data ? (
          <>
            {query.data.totalElements > 0 ? (
              <View style={styles.summaryRow}>
                <AppText variant="caption" tone="muted">
                  {query.data.totalElements === 1
                    ? '1 quiz público encontrado'
                    : `${query.data.totalElements} quizzes públicos encontrados`}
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
                  message="Esta página ficou vazia. Volte para a primeira página para continuar explorando."
                  actionLabel="Ir para a primeira página"
                  onAction={() => setPage(0)}
                />
              ) : hasSearch ? (
                <EmptyState
                  title="Nenhum quiz público encontrado"
                  message="Nenhum quiz público corresponde à sua busca. Tente outro título ou descrição."
                  actionLabel="Limpar busca"
                  onAction={() => {
                    setSearch('');
                    setPage(0);
                  }}
                />
              ) : (
                <EmptyState
                  title="Ainda não há quizzes públicos"
                  message="Quando alguém publicar um quiz, ele aparecerá aqui para toda a comunidade explorar."
                  actionLabel="Ir para meus quizzes"
                  onAction={() => router.push('/quizzes')}
                />
              )
            ) : (
              <View style={styles.list}>
                {query.data.content.map((quiz) => (
                  <QuizCard
                    key={quiz.id}
                    mode="public"
                    quiz={quiz}
                    isOwner={user?.id === quiz.ownerId}
                    onOpen={() =>
                      router.push({
                        pathname: '/explore/[id]',
                        params: { id: String(quiz.id) },
                      })
                    }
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
