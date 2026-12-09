import { apiFetch } from '@/lib/api';
import config from '@/config';

export async function communityApi<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await apiFetch(`${config.API_URL}${path}`, { ...options, headers: options.body instanceof FormData ? options.headers : { 'Content-Type': 'application/json', ...options.headers }, quietStatuses: [400, 403, 404, 409, 413, 429, 500, 502, 503, 504] });
  return response.json();
}
export function errorMessage(error: unknown) { return error instanceof Error ? error.message : 'Permintaan gagal. Silakan coba lagi.'; }
