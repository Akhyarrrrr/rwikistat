'use client';

import type { Chapter, Progress } from '@api';
import { ArrowLeft, ArrowRight, Check, FileText, MessagesSquare, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { useEffect } from 'react';
import { Markdown } from '@/components/markdown';
import { QuizView } from '@/components/quiz';
import { ShinyLab } from '@/components/shiny-lab';
import { api, useApi } from '@/lib/api';

type Part = { id: string; title: string; markdown?: string };

function minutesToRead(markdown: string): number {
  return Math.max(1, Math.round(markdown.split(/\s+/).length / 180));
}

export default function ChapterPage() {
  const { slug } = useParams<{ slug: string }>();
  const requested = useSearchParams().get('bagian');
  const router = useRouter();
  const { data: chapter, error } = useApi<Chapter>(`/chapters/${slug}`);
  const { data: progress, mutate: refreshProgress } = useApi<Progress[]>('/progress');
  const mine = progress?.find((item) => item.chapter === slug);

  const parts: Part[] = chapter ? [
    ...chapter.sections,
    ...(chapter.lab ? [{ id: 'lab', title: 'Lab interaktif' }] : []),
    ...(chapter.quiz ? [{ id: 'kuis', title: 'Kuis' }] : []),
  ] : [];
  const index = Math.max(0, parts.findIndex((part) => part.id === requested));
  const part = parts[index];
  const lastSectionIndex = (chapter?.sections.length ?? 0) - 1;

  // Remember the reading position; lab and quiz are not reading positions.
  useEffect(() => {
    if (part?.markdown === undefined) return;
    api(`/progress/${slug}`, { method: 'PUT', json: { lastSection: part.id } }).then(() => refreshProgress(), () => undefined);
  }, [slug, part?.id, part?.markdown, refreshProgress]);

  function go(target: number) {
    router.push(`/materi/${slug}?bagian=${parts[target].id}`);
  }

  async function finish() {
    await api(`/progress/${slug}`, { method: 'PUT', json: { lastSection: part.id, completed: true } }).catch(() => undefined);
    await refreshProgress();
    if (index + 1 < parts.length) go(index + 1);
  }

  if (error) return <p className="notice-error">{error.message}</p>;
  if (!chapter || !part) return <p className="text-muted" role="status">Memuat materi…</p>;

  const toc = (
    <ol className="grid gap-0.5 text-sm">
      {parts.map((item, itemIndex) => (
        <li key={item.id}>
          <Link href={`/materi/${slug}?bagian=${item.id}`} aria-current={item.id === part.id ? 'step' : undefined}
            className={`flex gap-2 rounded-lg px-3 py-2 hover:bg-mint-soft aria-[current=step]:bg-mint-soft aria-[current=step]:font-semibold aria-[current=step]:text-teal ${item.markdown !== undefined ? '' : 'mt-1 text-teal'}`}>
            <span className="flex-1">{item.title}</span>
            {item.markdown !== undefined && (mine?.completedAt || itemIndex < chapter.sections.findIndex((s) => s.id === mine?.lastSection)) && <Check size={16} className="mt-0.5 shrink-0 text-mint" aria-label="sudah dibaca" />}
          </Link>
        </li>
      ))}
    </ol>
  );

  return (
    <article>
      <Link href="/materi" className="inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-teal">
        <ArrowLeft size={16} aria-hidden />Semua bab
      </Link>
      <header className="mt-3 border-b border-line pb-6">
        <p className="font-mono text-sm font-semibold text-teal">Bab {chapter.number}</p>
        <h1 className="mt-1 text-2xl font-semibold md:text-4xl">{chapter.title}</h1>
        <div className="mt-4 flex flex-wrap gap-2">
          <Link href={`/tutor?bab=${slug}&bagian=${part.markdown !== undefined ? part.id : ''}`} className="btn-secondary"><Sparkles size={16} aria-hidden />Tanya tutor</Link>
          <Link href={`/forum/baru?bab=${slug}`} className="btn-secondary"><MessagesSquare size={16} aria-hidden />Diskusikan</Link>
          <a href={chapter.pdfUrl} target="_blank" rel="noreferrer" className="btn-secondary"><FileText size={16} aria-hidden />PDF asli</a>
        </div>
      </header>

      <div className="mt-6 grid gap-8 lg:grid-cols-[16rem_1fr]">
        <nav aria-label="Daftar isi bab" className="lg:sticky lg:top-24 lg:self-start">
          <details className="panel p-2 lg:hidden">
            <summary className="cursor-pointer px-3 py-2 font-semibold">Daftar isi ({index + 1}/{parts.length})</summary>
            {toc}
          </details>
          <div className="hidden lg:block">{toc}</div>
        </nav>

        <div className="min-w-0 max-w-3xl">
          <div className="mb-6 flex items-baseline justify-between gap-4">
            <h2 className="text-xl font-semibold md:text-2xl">{part.title}</h2>
            {part.markdown !== undefined && <span className="shrink-0 text-sm text-muted">{minutesToRead(part.markdown)} menit baca</span>}
          </div>

          {part.markdown !== undefined && <Markdown key={part.id} text={part.markdown} />}
          {part.id === 'lab' && chapter.lab && <ShinyLab code={chapter.lab} chapterNumber={chapter.number} />}
          {part.id === 'kuis' && chapter.quiz && (
            <QuizView key={slug} slug={slug} quiz={chapter.quiz} best={mine?.quizBest ?? null} onScored={() => refreshProgress()} />
          )}

          <div className="mt-10 flex gap-3 border-t border-line pt-6">
            {index > 0 && <button type="button" onClick={() => go(index - 1)} className="btn-secondary"><ArrowLeft size={16} aria-hidden />Sebelumnya</button>}
            {index === lastSectionIndex ? (
              <button type="button" onClick={finish} className="btn-primary ml-auto"><Check size={16} aria-hidden />Selesai membaca</button>
            ) : index + 1 < parts.length && (
              <button type="button" onClick={() => go(index + 1)} className="btn-primary ml-auto">{parts[index + 1].title}<ArrowRight size={16} aria-hidden /></button>
            )}
          </div>
        </div>
      </div>
    </article>
  );
}
