'use client';

import type { Page, PostSummary } from '@api';
import { PenLine, Search } from 'lucide-react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { ChapterSelect } from '@/components/chapter-select';
import { Pager } from '@/components/pager';
import { PostCard } from '@/components/post-card';
import { useApi } from '@/lib/api';

export default function ForumPage() {
  const params = useSearchParams();
  const router = useRouter();
  const q = params.get('q') ?? '';
  const chapter = params.get('bab') ?? '';
  const popular = params.get('urut') === 'populer';
  const page = Number(params.get('hal')) || 1;

  const query = new URLSearchParams({ sort: popular ? 'popular' : 'new', page: String(page) });
  if (q) query.set('q', q);
  if (chapter) query.set('chapter', chapter);
  const { data, error } = useApi<Page<PostSummary>>(`/posts?${query}`);

  function update(changes: Record<string, string>) {
    const next = new URLSearchParams(params);
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value);
      else next.delete(key);
    }
    if (!('hal' in changes)) next.delete('hal');
    router.replace(`/forum?${next}`);
  }

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-2xl font-semibold md:text-3xl">Forum</h1>
        <Link href={`/forum/baru${chapter ? `?bab=${chapter}` : ''}`} className="btn-primary"><PenLine size={16} aria-hidden />Tulis postingan</Link>
      </div>

      <div className="mt-6 grid gap-3 md:grid-cols-[1fr_16rem_auto]">
        <form role="search" onSubmit={(event) => { event.preventDefault(); update({ q: String(new FormData(event.currentTarget).get('q')).trim() }); }} className="relative">
          <Search size={18} className="pointer-events-none absolute top-3 left-3 text-muted" aria-hidden />
          <input key={q} name="q" defaultValue={q} placeholder="Cari judul atau isi…" aria-label="Cari postingan" className="input pl-10" />
        </form>
        <ChapterSelect value={chapter} onChange={(slug) => update({ bab: slug })} emptyLabel="Semua bab" />
        <div className="flex rounded-lg border border-line bg-white p-1" role="group" aria-label="Urutkan">
          {[['', 'Terbaru'], ['populer', 'Terpopuler']].map(([value, label]) => (
            <button key={label} type="button" onClick={() => update({ urut: value })} aria-pressed={(params.get('urut') ?? '') === value}
              className="rounded-md px-3 py-1.5 text-sm font-semibold text-muted aria-pressed:bg-mint-soft aria-pressed:text-teal">
              {label}
            </button>
          ))}
        </div>
      </div>

      {error && <p className="notice-error mt-6">{error.message}</p>}
      {data?.items.length === 0 && (
        <p className="panel mt-6 p-8 text-center text-muted">{q || chapter ? 'Tidak ada postingan yang cocok.' : 'Belum ada postingan. Mulai diskusi pertama!'}</p>
      )}
      <div className="mt-6 grid gap-3">
        {data?.items.map((post) => <PostCard key={post.id} post={post} />)}
      </div>
      {data && <Pager page={data.page} totalPages={data.totalPages} onPage={(next) => update({ hal: String(next) })} />}
    </>
  );
}
