'use client';

import type { ChapterSummary, Progress } from '@api';
import Link from 'next/link';
import { ChapterStatus } from '@/components/chapter-status';
import { useApi } from '@/lib/api';
import { chapterHref } from '@/lib/progress';

export default function ChaptersPage() {
  const { data: chapters, error } = useApi<ChapterSummary[]>('/chapters');
  const { data: progress } = useApi<Progress[]>('/progress');

  return (
    <>
      <h1 className="text-2xl font-semibold md:text-3xl">Materi</h1>
      <p className="mt-1 text-muted">Sepuluh bab buku Prof. Hizir. Kerjakan berurutan, mulai dari Bab 1.</p>
      {error && <p className="notice-error mt-6">{error.message}</p>}
      <ol className="mt-6 grid gap-3">
        {chapters?.map((chapter) => {
          const mine = progress?.find((item) => item.chapter === chapter.slug);
          return (
            <li key={chapter.slug}>
              <Link href={chapterHref(chapter.slug, mine?.lastSection)} className="panel flex items-center gap-4 p-4 hover:border-teal sm:p-5">
                <span className="w-10 shrink-0 text-center font-mono text-2xl font-bold text-teal">{chapter.number}</span>
                <span className="grid flex-1 gap-1">
                  <span className="font-semibold">{chapter.title}</span>
                  <span className="text-sm text-muted">
                    {chapter.sectionCount} bagian{chapter.hasLab ? ', lab interaktif' : ''}
                    {mine?.quizBest != null ? `, kuis terbaik ${mine.quizBest}/5` : ''}
                  </span>
                </span>
                <ChapterStatus progress={mine} />
              </Link>
            </li>
          );
        })}
      </ol>
    </>
  );
}
