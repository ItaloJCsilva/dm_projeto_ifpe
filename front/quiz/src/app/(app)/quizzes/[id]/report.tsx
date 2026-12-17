import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';

import { AppText, Badge, Banner, Button, Card, Screen } from '@/components/ui';
import { ContentMaxWidth, Radius, Spacing } from '@/constants/theme';
import { ErrorState, LoadingState } from '@/features/quizzes/components/state-views';
import { exportQuizReportCsv } from '@/features/reports/csv-export';
import { reportsApi } from '@/features/reports/api';
import { useQuizReport } from '@/features/reports/hooks';
import { formatPoints } from '@/features/rooms/format';
import { getApiErrorMessage } from '@/lib/api/errors';
import { formatDate } from '@/lib/format';
import { useTheme } from '@/hooks/use-theme';

export default function QuizReportScreen() {
  const params = useLocalSearchParams<{ id: string }>();
  const quizId = Number(params.id);
  const validQuizId = Number.isInteger(quizId) && quizId > 0;
  const query = useQuizReport(validQuizId ? quizId : 0);
  const colors = useTheme();
  const [exporting, setExporting] = useState(false);
  const [exportError, setExportError] = useState<string | null>(null);

  async function handleExport() {
    setExporting(true);
    setExportError(null);
    try {
      const csv = await reportsApi.getQuizCsv(quizId);
      await exportQuizReportCsv(quizId, csv);
    } catch (error) {
      setExportError(getApiErrorMessage(error));
    } finally {
      setExporting(false);
    }
  }

  if (!validQuizId) {
    return (
      <Screen scroll contentContainerStyle={styles.screenContent}>
        <View style={styles.page}>
          <ErrorState message="ID do quiz inválido." onRetry={() => router.back()} />
        </View>
      </Screen>
    );
  }

  return (
    <Screen scroll edges={['bottom']} contentContainerStyle={styles.screenContent}>
      <View style={styles.page}>
        {query.isLoading ? <LoadingState message="Carregando relatório..." /> : null}

        {query.isError ? (
          <ErrorState
            message={getApiErrorMessage(query.error)}
            onRetry={() => void query.refetch()}
            retrying={query.isFetching}
          />
        ) : null}

        {exportError ? <Banner message={exportError} tone="error" /> : null}

        {query.data ? (
          <>
            <View style={styles.heading}>
              <Badge label="RELATÓRIO DO PROFESSOR" tone="primary" />
              <AppText variant="display">{query.data.quizTitle}</AppText>
              <AppText tone="secondary">
                Resultados de todas as partidas concluídas deste quiz.
              </AppText>
            </View>

            <View style={styles.summaryRow}>
              <SummaryCard
                label="Partidas"
                value={String(query.data.completedMatches)}
                colors={colors}
              />
              <SummaryCard
                label="Participações"
                value={String(query.data.participantCount)}
                colors={colors}
              />
              <SummaryCard
                label="Média de pontos"
                value={formatPoints(Math.round(query.data.averageScore))}
                colors={colors}
              />
            </View>

            <Button
              title="Exportar CSV detalhado"
              onPress={() => void handleExport()}
              loading={exporting}
              fullWidth
            />

            {query.data.matches.length === 0 ? (
              <Card style={styles.emptyCard}>
                <AppText variant="subtitle">Nenhuma partida concluída</AppText>
                <AppText tone="secondary" style={styles.center}>
                  O relatório será preenchido assim que uma partida deste quiz terminar.
                </AppText>
              </Card>
            ) : (
              query.data.matches.map((match) => (
                <Card key={match.pin} style={styles.matchCard}>
                  <View style={styles.matchHeader}>
                    <View style={styles.matchTitle}>
                      <AppText variant="subtitle">Sala {match.pin}</AppText>
                      <AppText variant="caption" tone="secondary">
                        {match.quizTitle}
                      </AppText>
                      <AppText variant="caption" tone="muted">
                        Finalizada em {formatDate(match.finishedAt)}
                      </AppText>
                    </View>
                    <Badge
                      label={`${match.participantCount} ${
                        match.participantCount === 1 ? 'jogador' : 'jogadores'
                      }`}
                      tone="neutral"
                    />
                  </View>

                  <AppText variant="caption" tone="muted">
                    Média: {formatPoints(Math.round(match.averageScore))} pts
                  </AppText>

                  <View style={styles.section}>
                    <AppText variant="label">Classificação</AppText>
                    {match.players.map((player) => (
                      <View key={player.participantId} style={styles.playerRow}>
                        <View style={styles.playerName}>
                          <AppText variant="bodyStrong" numberOfLines={1}>
                            {player.rank}º · {player.displayName}
                          </AppText>
                          <AppText variant="caption" tone="muted">
                            {player.correctAnswers} acertos · {player.answeredQuestions} respostas
                            {player.guest ? ' · convidado' : ''}
                          </AppText>
                        </View>
                        <AppText variant="bodyStrong">{formatPoints(player.score)} pts</AppText>
                      </View>
                    ))}
                  </View>

                  <View style={styles.section}>
                    <AppText variant="label">Desempenho por pergunta</AppText>
                    {match.questions.map((question, index) => {
                      const correctOption = question.options.find((option) => option.correct);
                      return (
                        <View
                          key={question.questionId}
                          style={[styles.question, { borderColor: colors.border }]}>
                          <View style={styles.questionHeader}>
                            <AppText variant="bodyStrong" style={styles.questionText}>
                              {index + 1}. {question.text}
                            </AppText>
                            <Badge
                              label={`${Math.round(question.accuracyPercent)}%`}
                              tone={question.accuracyPercent >= 50 ? 'success' : 'accent'}
                            />
                          </View>
                          <AppText variant="caption" tone="muted">
                            {question.correctAnswers} de {question.totalAnswered} respostas certas
                            {' · '}
                            média de {Math.round(question.averageResponseTimeMs / 1000)}s
                          </AppText>
                          {correctOption ? (
                            <AppText variant="caption" style={{ color: colors.success }}>
                              Correta: {correctOption.text}
                            </AppText>
                          ) : null}
                          {question.options.map((option) => (
                            <View key={option.optionId} style={styles.optionRow}>
                              <AppText
                                variant="caption"
                                style={[
                                  styles.optionText,
                                  option.correct ? { color: colors.success } : null,
                                ]}>
                                {option.text}
                              </AppText>
                              <AppText variant="caption" tone="muted">
                                {option.answerCount}
                              </AppText>
                            </View>
                          ))}
                        </View>
                      );
                    })}
                  </View>
                </Card>
              ))
            )}
          </>
        ) : null}
      </View>
    </Screen>
  );
}

function SummaryCard({
  label,
  value,
  colors,
}: {
  label: string;
  value: string;
  colors: ReturnType<typeof useTheme>;
}) {
  return (
    <Card style={[styles.summaryCard, { borderColor: colors.border }]}>
      <AppText variant="title">{value}</AppText>
      <AppText variant="caption" tone="muted" style={styles.center}>
        {label}
      </AppText>
    </Card>
  );
}

const styles = StyleSheet.create({
  screenContent: {
    paddingHorizontal: Spacing.lg,
    paddingVertical: Spacing.lg,
  },
  page: {
    width: '100%',
    maxWidth: ContentMaxWidth,
    alignSelf: 'center',
    gap: Spacing.lg,
  },
  heading: {
    gap: Spacing.xs,
  },
  summaryRow: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  summaryCard: {
    flex: 1,
    minWidth: 0,
    alignItems: 'center',
    paddingHorizontal: Spacing.xs,
    paddingVertical: Spacing.md,
  },
  center: {
    textAlign: 'center',
  },
  emptyCard: {
    alignItems: 'center',
    gap: Spacing.xs,
  },
  matchCard: {
    gap: Spacing.md,
  },
  matchHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  matchTitle: {
    flex: 1,
    gap: 2,
  },
  section: {
    gap: Spacing.sm,
  },
  playerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
    paddingVertical: Spacing.xs,
  },
  playerName: {
    flex: 1,
    gap: 2,
  },
  question: {
    gap: Spacing.xs,
    padding: Spacing.md,
    borderWidth: StyleSheet.hairlineWidth,
    borderRadius: Radius.md,
  },
  questionHeader: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  questionText: {
    flex: 1,
  },
  optionRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  optionText: {
    flex: 1,
  },
});
