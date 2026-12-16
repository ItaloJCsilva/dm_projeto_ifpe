import axios, { create, isAxiosError, type InternalAxiosRequestConfig } from 'axios';

import { useAuthStore } from '@/features/auth/store';
import type { AuthResponse } from '@/features/auth/types';
import { API_BASE_URL, REQUEST_TIMEOUT_MS } from '@/lib/env';

type RetryableRequestConfig = InternalAxiosRequestConfig & { _retry?: boolean };

export const api = create({
  baseURL: API_BASE_URL,
  timeout: REQUEST_TIMEOUT_MS,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
  },
});

api.interceptors.request.use((config) => {
  const token = useAuthStore.getState().accessToken;

  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }

  return config;
});

let refreshPromise: Promise<string | null> | null = null;

async function requestNewAccessToken(): Promise<string | null> {
  const refreshToken = useAuthStore.getState().refreshToken;

  if (!refreshToken) {
    return null;
  }

  try {
    const { data } = await axios.post<AuthResponse>(
      `${API_BASE_URL}/api/auth/refresh`,
      { refreshToken },
      {
        timeout: REQUEST_TIMEOUT_MS,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
      },
    );

    await useAuthStore.getState().saveSession(data);
    return data.accessToken;
  } catch (error) {
    const isRejectedByServer =
      isAxiosError(error) && error.response !== undefined && error.response.status < 500;

    if (isRejectedByServer) {
      await useAuthStore.getState().signOut();
    }

    return null;
  }
}

function refreshAccessToken(): Promise<string | null> {
  if (!refreshPromise) {
    refreshPromise = requestNewAccessToken().finally(() => {
      refreshPromise = null;
    });
  }

  return refreshPromise;
}

api.interceptors.response.use(
  (response) => response,
  async (error: unknown) => {
    if (!isAxiosError(error) || !error.config) {
      return Promise.reject(error);
    }

    const original = error.config as RetryableRequestConfig;
    const isAuthRequest = original.url?.includes('/api/auth/') ?? false;

    if (error.response?.status !== 401 || original._retry || isAuthRequest) {
      return Promise.reject(error);
    }

    original._retry = true;

    const newAccessToken = await refreshAccessToken();

    if (!newAccessToken) {
      return Promise.reject(error);
    }

    return api(original);
  },
);
