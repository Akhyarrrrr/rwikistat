import type { ApiError, Me } from '@api';
import useSWR from 'swr';

export class RequestError extends Error {
  constructor(message: string, readonly status: number) {
    super(message);
  }
}

type Init = { method?: 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'; json?: unknown; form?: FormData };

/** Calls the API through the /api rewrite. Throws RequestError with the server's message. */
export async function api<T>(path: string, { method, json, form }: Init = {}): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      method: method ?? (json !== undefined || form ? 'POST' : 'GET'),
      headers: json !== undefined ? { 'content-type': 'application/json' } : undefined,
      body: form ?? (json !== undefined ? JSON.stringify(json) : undefined),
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

/** The signed-in user. A 401 error means nobody is signed in. */
export function useMe() {
  return useApi<Me>('/me');
}
