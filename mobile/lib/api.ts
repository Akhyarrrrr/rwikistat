import {auth} from '../firebase';
import {API_URL} from './config';
import {createApiFetch, resolveMedia, collectPages} from './runtime';
export const apiFetch = createApiFetch(API_URL, async () => auth.currentUser?.getIdToken() ?? null);
export const publicFetch = createApiFetch(API_URL, async () => null, fetch, 45000, false);
export const mediaUrl = (value?: string | null) => resolveMedia(value, API_URL);

export async function jsonRequest<T>(path: string, body?: unknown, method = 'POST'): Promise<T> {
  return (await apiFetch(path, {method, headers:{'Content-Type':'application/json'}, body:JSON.stringify(body)})).json();
}

export const fetchForumPages = (path: string, field: 'forumData' | 'bookmarks' = 'forumData') =>
  collectPages(async page => {
    const separator = path.includes('?') ? '&' : '?';
    const response = await apiFetch(`${path}${separator}page=${page}&limit=50`);
    return response.json();
  }, field);
