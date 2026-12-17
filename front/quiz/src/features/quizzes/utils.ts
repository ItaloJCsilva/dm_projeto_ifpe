import type { AnswerOption, Question } from './types';

export function parsePositiveIntParam(
  value: string | string[] | undefined,
): number | null {
  const raw = Array.isArray(value) ? value[0] : value;

  if (!raw) {
    return null;
  }

  const parsed = Number(raw);

  return Number.isInteger(parsed) && parsed > 0 ? parsed : null;
}

export function sortQuestions(questions: Question[]): Question[] {
  return [...questions].sort((first, second) => first.position - second.position);
}

export function sortOptions(options: AnswerOption[]): AnswerOption[] {
  return [...options].sort((first, second) => first.position - second.position);
}
