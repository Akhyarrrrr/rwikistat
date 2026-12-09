export class ApiError extends Error {
  constructor(message, status) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
  }
}

export function createAuthenticatedFetch({ baseUrl, getToken, fetchImpl = fetch }) {
  return async (input, options = {}) => {
    const url = new URL(input, baseUrl);
    if (url.origin !== new URL(baseUrl).origin) throw new Error('Permintaan harus melalui API lokal.');
    const token = await getToken();
    if (!token) throw new Error('Silakan masuk kembali.');
    const headers = new Headers(options.headers);
    headers.set('Authorization', `Bearer ${token}`);
    if (options.body instanceof FormData) headers.delete('Content-Type');
    const response = await fetchImpl(url, { ...options, headers, signal: options.signal ?? AbortSignal.timeout(45000) });
    if (!response.ok) {
      const body = await response.clone().json().catch(() => ({}));
      throw new ApiError(body.error || `Permintaan gagal (${response.status}).`, response.status);
    }
    return response;
  };
}
