import { api } from '@/lib/api/client';
import type { PageResponse, PlayerHistoryEntry, ProfileProgress } from './types';

export const profileApi = {
  getProgress: async (): Promise<ProfileProgress> => {
    const { data } = await api.get<ProfileProgress>('/api/users/me/progress');
    return data;
  },

  getHistory: async (page: number, size: number): Promise<PageResponse<PlayerHistoryEntry>> => {
    const { data } = await api.get<PageResponse<PlayerHistoryEntry>>('/api/users/me/history', {
      params: { page, size },
    });
    return data;
  },
};
