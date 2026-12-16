import type { QuestionType, QuizVisibility } from './types';

const VISIBILITY_LABELS: Record<QuizVisibility, string> = {
  PUBLIC: 'Público',
  PRIVATE: 'Privado',
};

const QUESTION_TYPE_LABELS: Record<QuestionType, string> = {
  MULTIPLE_CHOICE: 'Múltipla escolha',
  TRUE_FALSE: 'Verdadeiro ou falso',
};

export function getVisibilityLabel(visibility: QuizVisibility): string {
  return VISIBILITY_LABELS[visibility] ?? visibility;
}

export function getQuestionTypeLabel(type: QuestionType): string {
  return QUESTION_TYPE_LABELS[type] ?? type;
}

export function getQuestionCountLabel(count: number): string {
  return count === 1 ? '1 pergunta' : `${count} perguntas`;
}

export function getOptionLetter(index: number): string {
  return String.fromCharCode(65 + index);
}

export function getPointsLabel(points: number): string {
  return points === 1 ? '1 ponto' : `${points} pontos`;
}
