import { StyleSheet, View } from 'react-native';

import { AppText, Badge, Button, Card } from '@/components/ui';
import { Radius, Spacing } from '@/constants/theme';
import { useTheme } from '@/hooks/use-theme';
import {
  getOptionLetter,
  getPointsLabel,
  getQuestionTypeLabel,
} from '../format';
import type { Question } from '../types';
import { sortOptions } from '../utils';

export interface QuestionCardProps {
  question: Question;
  index: number;
  readOnly?: boolean;
  onEdit?: () => void;
  onDelete?: () => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  canMoveUp?: boolean;
  canMoveDown?: boolean;
  reordering?: boolean;
  deleting?: boolean;
}

export function QuestionCard({
  question,
  index,
  readOnly = false,
  onEdit,
  onDelete,
  onMoveUp,
  onMoveDown,
  canMoveUp = false,
  canMoveDown = false,
  reordering = false,
  deleting = false,
}: QuestionCardProps) {
  const colors = useTheme();
  const options = sortOptions(question.options);

  return (
    <Card>
      <View style={styles.header}>
        <View style={styles.badges}>
          <Badge label={`Pergunta ${index + 1}`} tone="primary" />
          <Badge label={getQuestionTypeLabel(question.type)} tone="neutral" />
        </View>
        <AppText variant="caption" tone="muted">
          {question.timeLimitSeconds} s • {getPointsLabel(question.points)}
        </AppText>
      </View>

      <AppText variant="bodyStrong">{question.text}</AppText>

      <View style={styles.options}>
        {options.map((option, optionIndex) => {
          const isCorrect = option.correct === true;

          return (
            <View
              key={option.id}
              style={[
                styles.optionRow,
                {
                  backgroundColor: isCorrect ? colors.successSoft : colors.surfaceMuted,
                  borderColor: isCorrect ? colors.success : colors.border,
                },
              ]}>
              <View
                style={[
                  styles.optionLetter,
                  { backgroundColor: isCorrect ? colors.success : colors.primarySoft },
                ]}>
                <AppText
                  variant="caption"
                  style={{ color: isCorrect ? colors.onPrimary : colors.primary }}>
                  {getOptionLetter(optionIndex)}
                </AppText>
              </View>
              <AppText tone={isCorrect ? 'default' : 'secondary'} style={styles.optionText}>
                {option.text}
              </AppText>
              {isCorrect ? <Badge label="Correta" tone="success" /> : null}
            </View>
          );
        })}
      </View>

      {!readOnly ? (
        <View style={styles.actions}>
          {onMoveUp && onMoveDown ? (
            <>
              <Button
                title="Subir"
                variant="ghost"
                onPress={onMoveUp}
                disabled={!canMoveUp || reordering || deleting}
                style={styles.actionButton}
              />
              <Button
                title="Descer"
                variant="ghost"
                onPress={onMoveDown}
                disabled={!canMoveDown || reordering || deleting}
                style={styles.actionButton}
              />
            </>
          ) : null}
          {onEdit ? (
            <Button
              title="Editar"
              variant="secondary"
              onPress={onEdit}
              disabled={reordering || deleting}
              style={styles.actionButton}
            />
          ) : null}
          {onDelete ? (
            <Button
              title="Excluir"
              variant="danger"
              onPress={onDelete}
              loading={deleting}
              disabled={reordering}
              style={styles.actionButton}
            />
          ) : null}
        </View>
      ) : null}
    </Card>
  );
}

const styles = StyleSheet.create({
  header: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: Spacing.sm,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.xs,
  },
  options: {
    gap: Spacing.sm,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.sm,
    borderWidth: 1,
    borderRadius: Radius.md,
    paddingHorizontal: Spacing.sm,
    paddingVertical: Spacing.sm,
  },
  optionLetter: {
    width: 26,
    height: 26,
    borderRadius: Radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  optionText: {
    flex: 1,
  },
  actions: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: Spacing.sm,
  },
  actionButton: {
    flexGrow: 1,
    minHeight: 42,
    paddingHorizontal: Spacing.sm,
  },
});
