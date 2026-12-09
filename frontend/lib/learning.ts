import config from '@/config';
import { apiFetch } from './api';

export interface LessonSummary { id: string; chapterId: string; title: string; summary: string; order: number; status: string }
export interface Chapter { id: string; chapter: number; title: string; description: string; lessons: LessonSummary[]; lessonCount: number }
export interface Exercise { id: string; type: 'choice' | 'r'; prompt: string; options?: { id: string; text: string }[]; starterCode?: string; hint?: string }
export interface PracticeField { name: string; label: string; type: 'numbers' | 'number' | 'select'; help?: string; min?: number; max?: number; step?: number; options?: { value: string; label: string }[] }
export interface PracticePreset { kind: string; title: string; description: string; fields: PracticeField[]; defaultInputs: Record<string, number[] | number | string>; starterCode: string }
export interface Lesson extends LessonSummary { objectives: string[]; content: string; revision: number; practice: Pick<PracticePreset, 'kind' | 'defaultInputs' | 'starterCode'> & Partial<Pick<PracticePreset, 'fields' | 'title' | 'description'>> | null; exercises: Exercise[]; reference?: { chapter?: number; moduleId?: string; title: string; url: string } }
export interface AdminExercise extends Exercise { answer?: string; explanation: string; checker?: string }
export interface AdminLesson extends Omit<Lesson, 'exercises'> { exercises: AdminExercise[]; editVersion?: number }
export interface AdminChapter { id: string; chapter: number; title: string; description: string; status: 'draft' | 'published'; editVersion?: number }
export interface LessonProgress { lessonId: string; revision: number; completed: boolean; exerciseResults: { exerciseId: string; passed: boolean }[] }
export interface LearningProgress { lessons: LessonProgress[]; completedLessons: number; totalLessons: number }
export interface PracticeResult { console: string; tables: { title: string; columns: string[]; rows: (string | number | null)[][] }[]; plots: { url: string }[]; code: string; sessionId: string | null; interactiveUrl?: string }

export async function publicLearning<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await fetch(`${config.API_URL}${path}`, { ...options, signal: options.signal ?? AbortSignal.timeout(45000) });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || `Permintaan gagal (${response.status}).`);
  return data;
}

export async function memberLearning<T>(path: string, options: RequestInit = {}): Promise<T> {
  const response = await apiFetch(`${config.API_URL}${path}`, { ...options, headers: { 'Content-Type': 'application/json', ...options.headers }, quietStatuses: [400, 401, 403, 404, 409, 422, 500, 503] });
  return response.json();
}

export function mediaUrl(path: string) {
  const url = new URL(path, config.API_URL);
  return url.origin === new URL(config.API_URL).origin ? url.href : '';
}
