export function localEndpoints(hostUri?: string | null, explicitApi?: string, explicitAuth?: string) {
  const host = hostUri?.replace(/^https?:\/\//, '').split(':')[0];
  if (!host && !explicitApi) throw new Error('Alamat LAN belum tersedia. Jalankan Expo dengan --lan atau isi EXPO_PUBLIC_API_URL.');
  const apiUrl = (explicitApi || `http://${host}:8080`).replace(/\/$/, '');
  const parsed = new URL(apiUrl);
  const isLocal = (value: string) => /^(localhost|127\.0\.0\.1|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)$/.test(value);
  if (parsed.protocol !== 'http:' || !isLocal(parsed.hostname)) throw new Error('Baseline hanya boleh terhubung ke layanan lokal melalui HTTP.');
  const authHost = explicitAuth || `${parsed.hostname}:9099`;
  const authUrl = new URL(`http://${authHost}`);
  if (!isLocal(authUrl.hostname) || authUrl.hostname !== parsed.hostname) throw new Error('Auth emulator harus memakai host lokal yang sama dengan API.');
  return {apiUrl, authHost};
}

export function resolveMedia(value: string | undefined | null, apiUrl: string): string {
  if (!value) return '';
  if (value.startsWith('/')) return `${apiUrl}${value}`;
  try {
    const url = new URL(value);
    if (url.origin === apiUrl) return value;
    if (['localhost', '127.0.0.1', '0.0.0.0'].includes(url.hostname)) return `${apiUrl}${url.pathname}${url.search}`;
  } catch { return ''; }
  return '';
}

export function createApiFetch(apiUrl: string, getToken: () => Promise<string | null>, transport: typeof fetch = fetch, timeoutMs = 45000, requireToken = true) {
  return async (path: string, init: RequestInit = {}): Promise<Response> => {
    const token = await getToken();
    if (!token && requireToken) throw new Error('Masuk untuk memakai fitur ini. Materi tetap dapat dibaca tanpa akun.');
    const headers = new Headers(init.headers);
    if (token) headers.set('Authorization', `Bearer ${token}`);
    if (typeof FormData !== 'undefined' && init.body instanceof FormData) headers.delete('Content-Type');
    const controller = new AbortController();
    const abortRequest = () => controller.abort();
    init.signal?.addEventListener('abort', abortRequest);
    if (init.signal?.aborted) controller.abort();
    const timer = setTimeout(abortRequest, timeoutMs);
    try {
      const response = await transport(`${apiUrl}${path}`, {...init, headers, signal: controller.signal});
      if (!response.ok) {
        const body = await response.text();
        let message = `Permintaan gagal (${response.status}).`;
        try { message = JSON.parse(body).error || message; } catch { if (body) message = body; }
        throw Object.assign(new Error(message), {status: response.status});
      }
      return response;
    } catch (error) {
      if (controller.signal.aborted) throw new Error('Permintaan ke layanan lokal melewati batas waktu atau dibatalkan. Silakan coba lagi.');
      if (error instanceof TypeError) throw new Error('Layanan lokal tidak dapat dihubungi. Pastikan ponsel dan komputer memakai Wi-Fi yang sama, lalu coba lagi.');
      throw error;
    } finally { clearTimeout(timer); init.signal?.removeEventListener('abort', abortRequest); }
  };
}

export async function collectPages<T>(loadPage: (page: number) => Promise<Record<string, unknown>>, field: 'forumData' | 'bookmarks'): Promise<T[]> {
  const results: T[] = [];
  let page = 1;
  let totalPages = 1;
  do {
    const data = await loadPage(page);
    const items = data[field];
    if (!Array.isArray(items)) throw new Error('Respons daftar forum tidak valid.');
    results.push(...items);
    totalPages = Number(data.totalPages ?? data.totalBookmarkPages ?? 1);
    page += 1;
  } while (page <= totalPages);
  return results;
}
