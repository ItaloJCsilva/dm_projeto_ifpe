import { StyleSheet, View } from 'react-native';

import { AppText, Badge, Button, Card } from '@/components/ui';
import { Spacing } from '@/constants/theme';
import { formatDate } from '@/lib/format';
import { getQuestionCountLabel, getVisibilityLabel } from '../format';
import type { QuizSummary } from '../types';

export type QuizCardProps =
  | {
      mode: 'mine';
      quiz: QuizSummary;
      onOpenQuestions: () => void;
      onEdit: () => void;
      onOpenReport: () => void;
      onHost: () => void;
      hosting?: boolean;
    }
  | {
      mode: 'public';
      quiz: QuizSummary;
      isOwner?: boolean;
      onOpen: () => void;
    };

export function QuizCard(props: QuizCardProps) {
  const { quiz } = props;

  const meta =
    props.mode === 'public'
      ? `${getQuestionCountLabel(quiz.questionCount)} • por @${quiz.ownerUsername} • Atualizado em ${formatDate(quiz.updatedAt)}`
      : `Atualizado em ${formatDate(quiz.updatedAt)}`;

  return (
    <Card>
      <View style={styles.badges}>
        <Badge
          label={getVisibilityLabel(quiz.visibility)}
          tone={quiz.visibility === 'PUBLIC' ? 'success' : 'neutral'}
        />
        {props.mode === 'mine' ? (
          <Badge label={getQuestionCountLabel(quiz.questionCount)} tone="primary" />
        ) : null}
        {props.mode === 'public' && props.isOwner ? (
          <Badge label="Seu quiz" tone="primary" />
        ) : null}
      </View>

      <View style={styles.content}>
        <AppText variant="subtitle">{quiz.title}</AppText>
        <AppText tone={quiz.description ? 'secondary' : 'muted'} numberOfLines={3}>
          {quiz.description?.trim() ? quiz.description : 'Sem descrição.'}
        </AppText>
      </View>

      <AppText variant="caption" tone="muted">
        {meta}
      </AppText>

      {props.mode === 'mine' ? (
        <View style={styles.actions}>
          <Button
            title="Perguntas"
            onPress={props.onOpenQuestions}
            style={styles.actionButton}
          />
          <Button
            title="Editar"
            variant="secondary"
            onPress={props.onEdit}
            style={styles.actionButton}
          />
        </View>
      ) : (
        <Button title="Ver detalhes" variant="secondary" onPress={props.onOpen} fullWidth />
      )}

      {props.mode === 'mine' ? (
        <Button
          title="Hospedar partida"
          onPress={props.onHost}
          loading={props.hosting}
          disabled={quiz.questionCount === 0}
          fullWidth
        />
      ) : null}

      {props.mode === 'mine' ? (
        <Button
          title="Relatório do professor"
          variant="ghost"
          onPress={props.onOpenReport}
          fullWidth
        />
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  content: {
    gap: Spacing.xs,
  },
  actions: {
    flexDirection: 'row',
    gap: Spacing.sm,
  },
  actionButton: {
    flex: 1,
  },
});
