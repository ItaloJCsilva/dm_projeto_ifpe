import { api } from '@/lib/api/client';
import type { TeacherReport } from './types';

export const reportsApi = {
  getQuizReport: async (quizId: number): Promise<TeacherReport> => {
    const { data } = await api.get<TeacherReport>(`/api/quizzes/${quizId}/report`);
    return data;
  },

  getQuizCsv: async (quizId: number): Promise<string> => {
    const { data } = await api.get<string>(`/api/quizzes/${quizId}/report.csv`, {
      responseType: 'text',
    });
    return data;
  },
};
