import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { profileApi } from './api';

const HISTORY_PAGE_SIZE = 20;

export const profileKeys = {
  progress: ['profile', 'progress'] as const,
  history: ['profile', 'history'] as const,
};

export function useProfileProgress() {
  return useQuery({
    queryKey: profileKeys.progress,
    queryFn: profileApi.getProgress,
  });
}

export function usePlayerHistory() {
  return useInfiniteQuery({
    queryKey: profileKeys.history,
    queryFn: ({ pageParam }) => profileApi.getHistory(pageParam, HISTORY_PAGE_SIZE),
    initialPageParam: 0,
    getNextPageParam: (lastPage) => (lastPage.last ? undefined : lastPage.page + 1),
  });
}
