/** Origin of the RWikiStat API, such as http://192.168.1.10:8080 (see .env.example). */
export const API_URL = (process.env.EXPO_PUBLIC_API_URL ?? '').replace(/\/$/, '');

if (!API_URL) throw new Error('EXPO_PUBLIC_API_URL is not set. Copy mobile/.env.example to mobile/.env.local.');

/** Uploads and book images are paths on the API, such as `/uploads/avatars/x.jpg`. */
export function mediaUrl(path: string): string {
  return path.startsWith('/') ? `${API_URL}${path}` : path;
}
