import type { ApiError, Me } from '@api';
import { useFocusEffect } from 'expo-router';
import { useCallback } from 'react';
import useSWR from 'swr';
import { authClient } from './auth-client';
import { API_URL } from './config';

export class RequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

type Init = { method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; json?: unknown; form?: FormData };

/** Calls the API with the stored session cookie. Throws RequestError with the server's message. */
export async function api<T>(path: string, { method, json, form }: Init = {}): Promise<T> {
  const headers: Record<string, string> = { cookie: await authClient.getCookie() };
  if (json !== undefined) headers['content-type'] = 'application/json';
  let response: Response;
  try {
    response = await fetch(`${API_URL}/api${path}`, {
      method: method ?? (json !== undefined || form ? 'POST' : 'GET'),
      headers,
      body: form ?? (json !== undefined ? JSON.stringify(json) : undefined),
      // The cookie is set by hand above; letting fetch add its own would conflict.
      credentials: 'omit',
    });
  } catch {
    throw new RequestError('Tidak bisa terhubung ke server. Periksa koneksi internetmu.', 0);
  }
  const body = response.status === 204 ? null : await response.json().catch(() => null);
  if (!response.ok) throw new RequestError((body as ApiError | null)?.error ?? 'Terjadi kesalahan pada server.', response.status);
  return body as T;
}

export function useApi<T>(path: string | null) {
  return useSWR<T, RequestError>(path, (key: string) => api<T>(key));
}

export function useMe() {
  return useApi<Me>('/me');
}

/** Text for a caught error, for showing to the student. */
export function errorText(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

/** Refetches when the screen comes back into view, since another screen may have changed the data. */
export function useRefreshOnFocus(refresh: () => unknown) {
  useFocusEffect(useCallback(() => {
    refresh();
  }, [refresh]));
}
