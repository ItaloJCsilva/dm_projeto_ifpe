import { api } from '@/lib/api/client';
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

function compactParams(
  params: ListMyQuizzesParams | ListQuizzesParams,
): Record<string, string | number> {
  const result: Record<string, string | number> = {};

  if (params.search?.trim()) {
    result.search = params.search.trim();
  }

  if (params.page !== undefined) {
    result.page = params.page;
  }

  if (params.size !== undefined) {
    result.size = params.size;
  }

  if (params.sort) {
    result.sort = params.sort;
  }

  if (params.direction) {
    result.direction = params.direction;
  }

  if ('visibility' in params && params.visibility) {
    result.visibility = params.visibility;
  }

  return result;
}

export const quizzesApi = {
  listPublic: async (params: ListQuizzesParams = {}): Promise<PageResponse<QuizSummary>> => {
    const { data } = await api.get<PageResponse<QuizSummary>>('/api/quizzes', {
      params: compactParams(params),
    });
    return data;
  },

  listMine: async (
    params: ListMyQuizzesParams = {},
  ): Promise<PageResponse<QuizSummary>> => {
    const { data } = await api.get<PageResponse<QuizSummary>>('/api/quizzes/mine', {
      params: compactParams(params),
    });
    return data;
  },

  getById: async (id: number): Promise<QuizDetail> => {
    const { data } = await api.get<QuizDetail>(`/api/quizzes/${id}`);
    return data;
  },

  create: async (payload: QuizPayload): Promise<QuizDetail> => {
    const { data } = await api.post<QuizDetail>('/api/quizzes', payload);
    return data;
  },

  update: async (id: number, payload: QuizPayload): Promise<QuizDetail> => {
    const { data } = await api.put<QuizDetail>(`/api/quizzes/${id}`, payload);
    return data;
  },

  remove: async (id: number): Promise<void> => {
    await api.delete(`/api/quizzes/${id}`);
  },

  createQuestion: async (quizId: number, payload: QuestionPayload): Promise<Question> => {
    const { data } = await api.post<Question>(`/api/quizzes/${quizId}/questions`, payload);
    return data;
  },

  updateQuestion: async (
    quizId: number,
    questionId: number,
    payload: QuestionPayload,
  ): Promise<Question> => {
    const { data } = await api.put<Question>(
      `/api/quizzes/${quizId}/questions/${questionId}`,
      payload,
    );
    return data;
  },

  removeQuestion: async (quizId: number, questionId: number): Promise<void> => {
    await api.delete(`/api/quizzes/${quizId}/questions/${questionId}`);
  },

  reorderQuestions: async (quizId: number, questionIds: number[]): Promise<Question[]> => {
    const { data } = await api.put<Question[]>(`/api/quizzes/${quizId}/questions/reorder`, {
      questionIds,
    });
    return data;
  },
};
