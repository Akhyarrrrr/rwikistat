'use client';

import type { ChapterSummary, ChatQuota, Page, PostSummary, Progress } from '@api';
import { ArrowRight, Sparkles } from 'lucide-react';
import Link from 'next/link';
import { PostCard } from '@/components/post-card';
import { useApi, useMe } from '@/lib/api';
import { chapterHref, resumeTarget } from '@/lib/progress';

export default function HomePage() {
  const { data: me } = useMe();
  const { data: chapters } = useApi<ChapterSummary[]>('/chapters');
  const { data: progress } = useApi<Progress[]>('/progress');
  const { data: posts } = useApi<Page<PostSummary>>('/posts');
  const { data: quota } = useApi<ChatQuota>('/chat/quota');

  const resume = chapters && progress ? resumeTarget(chapters, progress) : undefined;
  const finished = progress?.filter((item) => item.completedAt).length ?? 0;

  return (
    <div className="grid gap-8 lg:grid-cols-[1fr_20rem]">
      <div className="grid content-start gap-8">
        <h1 className="text-2xl font-semibold md:text-3xl">Halo, {me?.name.split(' ')[0]}.</h1>

        {resume !== undefined && (
          <section className="panel overflow-hidden">
            {resume ? (
              <Link href={chapterHref(resume.chapter.slug, resume.section)} className="group flex items-center gap-5 bg-linear-to-br from-teal to-mint p-6 text-white">
                <span className="font-mono text-5xl font-bold text-white/40">{resume.chapter.number}</span>
                <span className="grid gap-1">
                  <span className="text-sm text-white/80">{resume.started ? 'Lanjutkan belajar' : 'Mulai bab berikutnya'}</span>
                  <span className="text-xl font-semibold">{resume.chapter.title}</span>
                </span>
                <ArrowRight className="ml-auto shrink-0 transition-transform group-hover:translate-x-1" aria-hidden />
              </Link>
            ) : (
              <p className="p-6">Semua bab sudah selesai. Coba ulangi kuisnya atau jelajahi Playground.</p>
            )}
            <div className="flex items-center gap-4 px-6 py-4">
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-paper" role="progressbar" aria-valuemin={0} aria-valuemax={10} aria-valuenow={finished} aria-label="Bab selesai">
                <div className="h-full rounded-full bg-mint" style={{ width: `${finished * 10}%` }} />
              </div>
              <Link href="/materi" className="text-sm font-semibold text-teal hover:underline">{finished} dari 10 bab selesai</Link>
            </div>
          </section>
        )}

        <section>
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="text-lg font-semibold">Diskusi terbaru</h2>
            <Link href="/forum" className="text-sm font-semibold text-teal hover:underline">Lihat forum</Link>
          </div>
          {posts?.items.length === 0 && <p className="panel p-6 text-muted">Belum ada diskusi. Jadilah yang pertama bertanya di forum.</p>}
          <div className="grid gap-3">
            {posts?.items.slice(0, 4).map((post) => <PostCard key={post.id} post={post} />)}
          </div>
        </section>
      </div>

      <aside className="grid content-start gap-4">
        <Link href="/tutor" className="panel flex gap-3 p-5 hover:border-teal">
          <Sparkles className="shrink-0 text-teal" aria-hidden />
          <span>
            <span className="block font-semibold">Tutor AI</span>
            <span className="text-sm text-muted">
              {quota ? `Sisa ${quota.remaining} dari ${quota.limit} pertanyaan hari ini.` : 'Tanya apa saja soal statistika dan R.'}
            </span>
          </span>
        </Link>
        <Link href="/playground" className="panel block bg-console p-5 text-console-text hover:border-mint">
          <span className="font-mono font-semibold text-mint">&gt;_ Playground R</span>
          <span className="mt-1 block text-sm text-console-text/70">Tulis dan jalankan kode R bebas, langsung di browser.</span>
        </Link>
      </aside>
    </div>
  );
}
