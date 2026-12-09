"use client";
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { UserAuth } from '@/app/context/authContext';
import { communityApi, errorMessage } from '@/components/community/api';
import Pager from '@/components/community/Pager';
import ForumCard from './ForumCard';
import { byId } from './model.mjs';
import type { ForumPost } from './types';

interface FeedResult { forumData?: ForumPost[]; bookmarks?: ForumPost[]; currentPage: number; totalPages: number; totalPosts?: number; totalBookmarks?: number }
export default function ForumFeed({ ownerUid, allowFilters = true, initialQuery = '' }: { ownerUid?: string; allowFilters?: boolean; initialQuery?: string }) {
  const { user } = UserAuth();
  const [posts, setPosts] = useState<Record<string, ForumPost>>({});
  const [ids, setIds] = useState<string[]>([]);
  const [filter, setFilter] = useState(ownerUid ? 'posted' : 'all');
  const [query, setQuery] = useState(initialQuery);
  const [search, setSearch] = useState(initialQuery);
  const [sort, setSort] = useState('newest');
  const [page, setPage] = useState(1);
  const [pages, setPages] = useState(0);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const generation = useRef(0);
  const load = useCallback(async () => {
    if (!user) return;
    const version = ++generation.current; setLoading(true); setError('');
    try {
      const target = filter === 'bookmarks' ? `/api/forum/bookmarks/${encodeURIComponent(user.uid)}` : filter === 'posted' ? `/api/forum/posted/${encodeURIComponent(ownerUid || user.uid)}` : '/api/forum/page';
      const data = await communityApi<FeedResult>(`${target}?page=${page}&query=${encodeURIComponent(search)}&sort=${sort}`);
      if (version !== generation.current) return;
      if (data.totalPages > 0 && page > data.totalPages) { setPage(data.totalPages); return; }
      const rows = data.forumData || data.bookmarks || [];
      setPosts(byId(rows)); setIds(rows.map(post => post.id)); setPages(data.totalPages); setTotal(data.totalPosts ?? data.totalBookmarks ?? rows.length);
    } catch (failure) { if (version === generation.current) setError(errorMessage(failure)); }
    finally { if (version === generation.current) setLoading(false); }
  }, [filter, ownerUid, page, search, sort, user]);
  const invalidate = useCallback(() => { generation.current++; }, []);
  useEffect(() => { void load(); return invalidate; }, [load, invalidate]);
  function change(post: ForumPost) {
    setPosts(current => ({ ...current, [post.id]: post }));
    if (filter === 'bookmarks' && !(post.data.bookmarks || []).includes(user?.uid || '')) { setIds(current => current.filter(id => id !== post.id)); setTotal(current => Math.max(0, current - 1)); }
  }
  function searchPosts(event: FormEvent) { event.preventDefault(); setPage(1); setSearch(query.trim()); }
  return <section className="community-stack" aria-label="Daftar diskusi">{allowFilters && <div className="community-tabs" aria-label="Tampilkan diskusi">{[['all', 'Semua diskusi'], ['posted', 'Diskusi saya'], ['bookmarks', 'Tersimpan']].map(([value, label]) => <button key={value} aria-pressed={filter === value} onClick={() => { setFilter(value); setPage(1); }}>{label}</button>)}</div>}<form className="community-toolbar" onSubmit={searchPosts}><label className="community-field">Cari diskusi<input type="search" value={query} maxLength={100} onChange={event => setQuery(event.target.value)} placeholder="Judul, data, atau kode R" /></label><label className="community-field">Urutkan<select value={sort} onChange={event => { setSort(event.target.value); setPage(1); }}><option value="newest">Terbaru</option><option value="oldest">Terlama</option><option value="mostLiked">Paling disukai</option><option value="mostBookmarked">Paling disimpan</option></select></label><button className="community-button" disabled={loading}>Cari</button>{search && <button type="button" className="community-button" onClick={() => { setSearch(''); setQuery(''); setPage(1); }}>Hapus pencarian</button>}</form>{loading ? <p role="status">Memuat diskusi…</p> : error ? <div className="community-alert" role="alert"><p>{error}</p><button className="community-button" onClick={() => void load()}>Coba lagi</button></div> : <><p className="community-muted" role="status">{total} diskusi{search && ` untuk “${search}”`}</p>{ids.length === 0 && <div className="community-panel"><h2>{search ? 'Belum ada hasil yang cocok' : filter === 'bookmarks' ? 'Belum ada diskusi tersimpan' : 'Belum ada diskusi'}</h2><p>{search ? 'Coba kata pencarian yang lebih singkat atau hapus pencarian.' : filter === 'bookmarks' ? 'Tekan Simpan pada diskusi yang ingin dibaca kembali.' : 'Mulai dengan pertanyaan dari materi yang sedang Anda pelajari.'}</p><Link className="community-link" href="/forum#tulis-diskusi">Tulis pertanyaan</Link></div>}{ids.map(id => posts[id] && <ForumCard key={id} post={posts[id]} onChange={change} onDelete={deleted => { setIds(current => current.filter(id => id !== deleted)); setTotal(current => Math.max(0, current - 1)); void load(); }} />)}<Pager page={page} pages={pages} busy={loading} onChange={setPage} /></>}</section>;
}
