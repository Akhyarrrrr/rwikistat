import axios from 'axios';
import { auth } from '@/app/firebaseConfig';
import config from '@/config';
import { ApiError, createAuthenticatedFetch } from './api-transport.mjs';

export function reportApiError(error: unknown) {
  const message = error instanceof Error ? error.message : 'Permintaan gagal. Silakan coba lagi.';
  if (typeof window !== 'undefined') window.dispatchEvent(new CustomEvent('api-error', { detail: message }));
}

export async function getToken() {
  await auth.authStateReady();
  if (!auth.currentUser) throw new Error('Silakan masuk kembali.');
  return auth.currentUser.getIdToken();
}

const request = createAuthenticatedFetch({ baseUrl: config.API_URL, getToken });
export const apiFetch = async (input: RequestInfo | URL, options: RequestInit & { quietStatuses?: number[] } = {}): Promise<Response> => {
  const { quietStatuses = [], ...requestOptions } = options;
  try {
    return await request(String(input), requestOptions);
  } catch (error) {
    if (!(error instanceof ApiError && quietStatuses.includes(error.status))) reportApiError(error);
    throw error;
  }
};

const api = axios.create({ baseURL: config.API_URL, timeout: 45000 });
api.interceptors.request.use(async request => {
  const url = new URL(request.url || '', config.API_URL);
  if (url.origin !== new URL(config.API_URL).origin) throw new Error('Permintaan harus melalui API lokal.');
  request.headers.set('Authorization', `Bearer ${await getToken()}`);
  if (request.data instanceof FormData) request.headers.delete('Content-Type');
  return request;
});
api.interceptors.response.use(response => response, error => {
  const failure = new ApiError(error.response?.data?.error || error.message || 'Permintaan gagal.', error.response?.status || 0);
  reportApiError(failure);
  return Promise.reject(failure);
});
export default api;
