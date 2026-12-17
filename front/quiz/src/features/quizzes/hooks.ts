import {
  keepPreviousData,
  useMutation,
  useQuery,
  useQueryClient,
} from '@tanstack/react-query';

import { quizzesApi } from './api';
import type {
  ListMyQuizzesParams,
  ListQuizzesParams,
  PageResponse,
  Question,
  QuestionPayload,
  QuizDetail,
  QuizPayload,
  QuizSummary,
} from './types';
import { sortQuestions } from './utils';

export const quizKeys = {
  all: ['quizzes'] as const,
  publicLists: () => [...quizKeys.all, 'public'] as const,
  publicList: (params: ListQuizzesParams) => [...quizKeys.publicLists(), params] as const,
  mineLists: () => [...quizKeys.all, 'mine'] as const,
  mineList: (params: ListMyQuizzesParams) => [...quizKeys.mineLists(), params] as const,
  details: () => [...quizKeys.all, 'detail'] as const,
  detail: (id: number) => [...quizKeys.details(), id] as const,
};

function invalidateQuizLists(queryClient: ReturnType<typeof useQueryClient>) {
  void queryClient.invalidateQueries({ queryKey: quizKeys.mineLists() });
  void queryClient.invalidateQueries({ queryKey: quizKeys.publicLists() });
}

export function useMyQuizzes(params: ListMyQuizzesParams) {
  return useQuery<PageResponse<QuizSummary>>({
    queryKey: quizKeys.mineList(params),
    queryFn: () => quizzesApi.listMine(params),
    placeholderData: keepPreviousData,
  });
}

export function usePublicQuizzes(params: ListQuizzesParams) {
  return useQuery<PageResponse<QuizSummary>>({
    queryKey: quizKeys.publicList(params),
    queryFn: () => quizzesApi.listPublic(params),
    placeholderData: keepPreviousData,
  });
}

export function useQuizDetail(id: number | null) {
  return useQuery<QuizDetail>({
    queryKey: quizKeys.detail(id ?? 0),
    queryFn: () => {
      if (id === null) {
        throw new Error('Quiz inválido.');
      }

      return quizzesApi.getById(id);
    },
    enabled: id !== null,
  });
}

export function useCreateQuiz() {
  const queryClient = useQueryClient();

  return useMutation<QuizDetail, Error, QuizPayload>({
    mutationFn: quizzesApi.create,
    onSuccess: (quiz) => {
      queryClient.setQueryData(quizKeys.detail(quiz.id), quiz);
      invalidateQuizLists(queryClient);
    },
  });
}

export function useUpdateQuiz(id: number) {
  const queryClient = useQueryClient();

  return useMutation<QuizDetail, Error, QuizPayload>({
    mutationFn: (payload) => quizzesApi.update(id, payload),
    onSuccess: (quiz) => {
      queryClient.setQueryData(quizKeys.detail(id), quiz);
      invalidateQuizLists(queryClient);
    },
  });
}

export function useDeleteQuiz() {
  const queryClient = useQueryClient();

  return useMutation<void, Error, number>({
    mutationFn: quizzesApi.remove,
    onSuccess: (_, id) => {
      queryClient.removeQueries({ queryKey: quizKeys.detail(id) });
      invalidateQuizLists(queryClient);
    },
  });
}

export function useSaveQuestion(quizId: number, questionId: number | null) {
  const queryClient = useQueryClient();

  return useMutation<Question, Error, QuestionPayload>({
    mutationFn: (payload) =>
      questionId === null
        ? quizzesApi.createQuestion(quizId, payload)
        : quizzesApi.updateQuestion(quizId, questionId, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: quizKeys.detail(quizId) });
      invalidateQuizLists(queryClient);
    },
  });
}

export function useDeleteQuestion(quizId: number) {
  const queryClient = useQueryClient();

  return useMutation<void, Error, number>({
    mutationFn: (questionId) => quizzesApi.removeQuestion(quizId, questionId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: quizKeys.detail(quizId) });
      invalidateQuizLists(queryClient);
    },
  });
}

export function useReorderQuestions(quizId: number) {
  const queryClient = useQueryClient();

  return useMutation<Question[], Error, number[]>({
    mutationFn: (questionIds) => quizzesApi.reorderQuestions(quizId, questionIds),
    onSuccess: (questions) => {
      queryClient.setQueryData<QuizDetail>(quizKeys.detail(quizId), (current) =>
        current
          ? { ...current, questions: sortQuestions(questions) }
          : current,
      );
      invalidateQuizLists(queryClient);
    },
  });
}
