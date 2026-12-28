import type { ChapterSummary, Progress } from '@api';
import type { Href } from 'expo-router';

export type Resume = { chapter: ChapterSummary; section?: string; started: boolean };

/** Where "continue learning" goes: the chapter read most recently, or else the first one not finished. */
export function resumeTarget(chapters: ChapterSummary[], progress: Progress[]): Resume | null {
  const latest = [...progress].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt))[0];
  if (latest && !latest.completedAt) {
    const chapter = chapters.find((item) => item.slug === latest.chapter);
    if (chapter) return { chapter, section: latest.lastSection, started: true };
  }
  const next = chapters.find((chapter) => !progress.some((item) => item.chapter === chapter.slug && item.completedAt));
  if (!next) return null;
  const started = progress.find((item) => item.chapter === next.slug);
  return { chapter: next, section: started?.lastSection, started: Boolean(started) };
}

export function chapterHref(slug: string, section?: string): Href {
  return { pathname: '/materi/[slug]', params: section ? { slug, bagian: section } : { slug } };
}
