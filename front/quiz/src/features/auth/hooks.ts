import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { useCallback } from 'react';

import { authApi } from './api';
import { useAuthStore } from './store';
import type { AuthResponse, LoginPayload, RegisterPayload, User } from './types';

export const authKeys = {
  me: ['auth', 'me'] as const,
};

export function useLogin() {
  const saveSession = useAuthStore((state) => state.saveSession);
  const queryClient = useQueryClient();

  return useMutation<AuthResponse, Error, LoginPayload>({
    mutationFn: authApi.login,
    onSuccess: async (data) => {
      queryClient.setQueryData(authKeys.me, data.user);
      await saveSession(data);
    },
  });
}

export function useRegister() {
  const saveSession = useAuthStore((state) => state.saveSession);
  const queryClient = useQueryClient();

  return useMutation<AuthResponse, Error, RegisterPayload>({
    mutationFn: authApi.register,
    onSuccess: async (data) => {
      queryClient.setQueryData(authKeys.me, data.user);
      await saveSession(data);
    },
  });
}

export function useMe() {
  const status = useAuthStore((state) => state.status);
  const storedUser = useAuthStore((state) => state.user);
  const setUser = useAuthStore((state) => state.setUser);

  return useQuery<User>({
    queryKey: authKeys.me,
    queryFn: async () => {
      const freshUser = await authApi.me();
      setUser(freshUser);
      return freshUser;
    },
    enabled: status === 'authenticated',
    initialData: storedUser ?? undefined,
    initialDataUpdatedAt: 0,
    staleTime: 0,
  });
}

export function useLogout() {
  const signOut = useAuthStore((state) => state.signOut);
  const queryClient = useQueryClient();

  return useCallback(async () => {
    await signOut();
    queryClient.clear();
  }, [queryClient, signOut]);
}
