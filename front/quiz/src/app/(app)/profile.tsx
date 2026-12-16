import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Avatar, Button, Card, Screen } from '@/components/ui';
import { ContentMaxWidth, Spacing } from '@/constants/theme';
import { LogoutButton } from '@/features/auth/components/logout-button';
import { useAuthStore } from '@/features/auth/store';
import { ErrorState, LoadingState } from '@/features/quizzes/components/state-views';
import { usePlayerHistory, useProfileProgress } from '@/features/profile/hooks';
import { formatPoints } from '@/features/rooms/format';
import { useTheme } from '@/hooks/use-theme';
import { getApiErrorMessage } from '@/lib/api/errors';
import { getDisplayName, getRoleLabel } from '@/lib/format';

interface InfoRowProps {
  label: string;
  value: string;
}

function InfoRow({ label, value }: InfoRowProps) {
  return (
    <View style={styles.infoRow}>
      <AppText variant="caption" tone="muted">
        {label}
      </AppText>
      <AppText variant="bodyStrong">{value}</AppText>
    </View>
  );
}

export default function ProfileScreen() {
  const colors = useTheme();
  const user = useAuthStore((state) => state.user);
  const progress = useProfileProgress();
  const history = usePlayerHistory();
  const refetchProgress = progress.refetch;
  const refetchHistory = history.refetch;

  useFocusEffect(
    useCallback(() => {
      void refetchProgress();
      void refetchHistory();
    }, [refetchHistory, refetchProgress]),
  );

  if (!user) {
    return null;
  }

  const displayName = getDisplayName(user);

  return (
    <Screen scroll edges={['bottom']} contentContainerStyle={styles.screenContent}>
      <View style={styles.container}>
        <View style={styles.hero}>
          <Avatar name={displayName} size={84} />
          <View style={styles.heroText}>
            <AppText variant="title">{displayName}</AppText>
            <AppText tone="secondary">@{user.username}</AppText>
          </View>
        </View>

        <Card>
          <InfoRow label="Nome completo" value={user.fullName?.trim() || 'Não informado'} />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <InfoRow label="Username" value={`@${user.username}`} />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <InfoRow label="E-mail" value={user.email} />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <InfoRow label="Perfil" value={getRoleLabel(user.role)} />
          <View style={[styles.divider, { backgroundColor: colors.border }]} />
          <InfoRow label="ID do usuário" value={`#${user.id}`} />
        </Card>

        {progress.isLoading ? <LoadingState message="Carregando seu progresso..." /> : null}
        {progress.isError ? (
          <ErrorState
            message={getApiErrorMessage(progress.error)}
            onRetry={() => void progress.refetch()}
            retrying={progress.isFetching}
          />
        ) : null}

        {progress.data ? (
          <>
            <Card style={styles.progressCard}>
              <AppText variant="subtitle">Meu progresso</AppText>
              <View style={styles.statsRow}>
                <View style={styles.stat}>
                  <AppText variant="title">{formatPoints(progress.data.experiencePoints)}</AppText>
                  <AppText variant="caption" tone="muted">
                    XP
                  </AppText>
                </View>
                <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
                <View style={styles.stat}>
                  <AppText variant="title">{progress.data.completedMatches}</AppText>
                  <AppText variant="caption" tone="muted">
                    partidas
                  </AppText>
                </View>
                <View style={[styles.statDivider, { backgroundColor: colors.border }]} />
                <View style={styles.stat}>
                  <AppText variant="title">{progress.data.totalCorrectAnswers}</AppText>
                  <AppText variant="caption" tone="muted">
                    acertos
                  </AppText>
                </View>
              </View>
            </Card>

            <Card style={styles.achievementsCard}>
              <AppText variant="subtitle">Conquistas</AppText>
              {progress.data.achievements.length > 0 ? (
                progress.data.achievements.map((achievement) => (
                  <View
                    key={achievement.code}
                    style={[styles.achievement, { borderColor: colors.border }]}>
                    <Avatar name={achievement.name} size={42} />
                    <View style={styles.achievementText}>
                      <AppText variant="bodyStrong">{achievement.name}</AppText>
                      <AppText variant="caption" tone="secondary">
                        {achievement.description}
                      </AppText>
                    </View>
                  </View>
                ))
              ) : (
                <AppText tone="muted">
                  Suas conquistas aparecerão aqui conforme você concluir partidas.
                </AppText>
              )}
            </Card>
          </>
        ) : null}

        <Card style={styles.historyCard}>
          <AppText variant="subtitle">Histórico de partidas</AppText>
          {history.isLoading ? <LoadingState message="Carregando partidas..." /> : null}
          {history.isError ? (
            <ErrorState
              message={getApiErrorMessage(history.error)}
              onRetry={() => void history.refetch()}
              retrying={history.isFetching}
            />
          ) : null}

          {history.data?.pages.every((page) => page.empty) ? (
            <AppText tone="muted">
              Você ainda não concluiu partidas com esta conta. Entre em uma sala para começar.
            </AppText>
          ) : null}

          {history.data?.pages.flatMap((page) => page.content).map((match) => (
            <View
              key={match.pin}
              style={[styles.historyEntry, { borderColor: colors.border }]}>
              <View style={styles.historyTitle}>
                <AppText variant="bodyStrong" numberOfLines={1}>
                  {match.quizTitle}
                </AppText>
                <AppText variant="caption" tone="muted">
                  {new Date(match.finishedAt).toLocaleDateString()}
                </AppText>
              </View>
              <View style={styles.historyResult}>
                <AppText variant="label">{match.rank}º lugar</AppText>
                <AppText variant="caption" tone="secondary">
                  {formatPoints(match.score)} pts · {match.correctAnswers}/{match.totalQuestions} acertos
                  · +{match.experiencePointsEarned} XP
                </AppText>
              </View>
            </View>
          ))}

          {history.hasNextPage ? (
            <Button
              title="Carregar partidas anteriores"
              variant="secondary"
              onPress={() => void history.fetchNextPage()}
              loading={history.isFetchingNextPage}
              fullWidth
            />
          ) : null}
        </Card>

        <Card>
          <AppText variant="subtitle">Sessão segura</AppText>
          <AppText tone="secondary">
            Seus tokens ficam guardados no armazenamento criptografado do dispositivo
            (SecureStore) e são renovados automaticamente pelo Axios quando o access token
            expira.
          </AppText>
        </Card>

        <LogoutButton size="lg" />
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
    gap: Spacing.xl,
  },
  hero: {
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.md,
  },
  heroText: {
    alignItems: 'center',
    gap: Spacing.xs,
  },
  infoRow: {
    gap: 2,
  },
  progressCard: {
    gap: Spacing.md,
  },
  statsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
  },
  stat: {
    flex: 1,
    alignItems: 'center',
  },
  statDivider: {
    width: StyleSheet.hairlineWidth,
    height: 36,
  },
  achievementsCard: {
    gap: Spacing.md,
  },
  achievement: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  achievementText: {
    flex: 1,
    gap: 2,
  },
  historyCard: {
    gap: Spacing.md,
  },
  historyEntry: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.md,
    paddingVertical: Spacing.sm,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  historyTitle: {
    flex: 1,
    gap: 2,
  },
  historyResult: {
    alignItems: 'flex-end',
    gap: 2,
  },
  divider: {
    height: StyleSheet.hairlineWidth,
  },
});
