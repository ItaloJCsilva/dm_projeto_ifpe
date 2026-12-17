import { isAxiosError } from 'axios';

import { API_BASE_URL } from '@/lib/env';

interface ApiErrorBody {
  status?: number;
  message?: string;
  error?: string;
  errors?: Record<string, string>;
}

export function getApiErrorMessage(error: unknown): string {
  if (isAxiosError(error)) {
    const data = error.response?.data as ApiErrorBody | undefined;

    if (data?.errors) {
      const firstFieldError = Object.values(data.errors).find(Boolean);
      if (firstFieldError) {
        return firstFieldError;
      }
    }

    if (data?.message) {
      return data.message;
    }

    if (error.code === 'ECONNABORTED') {
      return 'A conexão demorou demais para responder. Tente novamente.';
    }

    if (!error.response) {
      return `Não foi possível conectar à API em ${API_BASE_URL}. Verifique se o backend está rodando e se o celular está na mesma rede.`;
    }

    if (error.response.status === 401) {
      return 'Credenciais inválidas. Confira seus dados e tente novamente.';
    }

    if (error.response.status >= 500) {
      return 'O servidor encontrou um erro. Tente novamente em instantes.';
    }
  }

  if (error instanceof Error && error.message) {
    return error.message;
  }

  return 'Algo deu errado. Tente novamente.';
}
