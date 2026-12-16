import { useQuery } from '@tanstack/react-query';

import { reportsApi } from './api';

export const reportKeys = {
  quiz: (quizId: number) => ['reports', 'quiz', quizId] as const,
};

export function useQuizReport(quizId: number) {
  return useQuery({
    queryKey: reportKeys.quiz(quizId),
    queryFn: () => reportsApi.getQuizReport(quizId),
    enabled: Number.isInteger(quizId) && quizId > 0,
  });
}
