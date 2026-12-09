"use client";
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import { useParams, useRouter } from 'next/navigation';
import Link from 'next/link';
import { UserAuth } from '@/app/context/authContext';
import { communityApi, errorMessage } from '@/components/community/api';
import useSavedDraft from '@/components/community/useSavedDraft';
import ForumCard, { Author } from '@/components/forum/ForumCard';
import type { ForumComment, ForumPost } from '@/components/forum/types';

export default function ForumDetail() {
  const { forumId } = useParams<{ forumId: string }>();
  const { user } = UserAuth();
  const router = useRouter();
  const [post, setPost] = useState<ForumPost | null>(null);
  const [comments, setComments] = useState<ForumComment[]>([]);
  const [loading, setLoading] = useState(true);
  const [commentsLoading, setCommentsLoading] = useState(true);
  const [error, setError] = useState('');
  const [commentError, setCommentError] = useState('');
  const [busy, setBusy] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const lock = useRef(false);
  const generation = useRef(0);
  const commentsGeneration = useRef(0);
  const { draft, setDraft, ready, storageError } = useSavedDraft(`rwikistat:comment:${user?.uid}:${forumId}`, { text: '' });
  const loadComments = useCallback(async () => {
    const version = ++commentsGeneration.current;
    setCommentsLoading(true); setCommentError('');
    try { const result = await communityApi<ForumComment[]>(`/api/forum/${encodeURIComponent(forumId)}/comments`); if (version === commentsGeneration.current) setComments(result); }
    catch (failure) { if (version === commentsGeneration.current) setCommentError(errorMessage(failure)); }
    finally { if (version === commentsGeneration.current) setCommentsLoading(false); }
  }, [forumId]);
  const load = useCallback(async () => {
    const version = ++generation.current; setLoading(true); setError('');
    try { const result = await communityApi<ForumPost>(`/api/forum/${encodeURIComponent(forumId)}`); if (version === generation.current) setPost(result); }
    catch (failure) { if (version === generation.current) setError(errorMessage(failure)); }
    finally { if (version === generation.current) setLoading(false); }
  }, [forumId]);
  const invalidate = useCallback(() => { generation.current++; commentsGeneration.current++; }, []);
  useEffect(() => { void load(); void loadComments(); return invalidate; }, [load, loadComments, invalidate]);
  async function comment(event: FormEvent) {
    event.preventDefault(); if (lock.current || commentsLoading || !draft.text.trim()) return;
    lock.current = true; setBusy(true); setCommentError('');
    try {
      const result = await communityApi<{ id: string }>(`/api/forum/${encodeURIComponent(forumId)}/comments`, { method: 'POST', body: JSON.stringify({ text: draft.text.trim() }) });
      const text = draft.text.trim(); setDraft({ text: '' });
      setPost(current => current && { ...current, commentCount: current.commentCount + 1 });
      if (user) setComments(current => [{ id: result.id, data: { uid: user.uid, text, createdAt: { _seconds: Math.floor(Date.now() / 1000) } }, user: { uid: user.uid, displayName: user.displayName || 'Anda', photoURL: user.photoURL || '' } }, ...current]);
    } catch (failure) { setCommentError(errorMessage(failure)); }
    finally { lock.current = false; setBusy(false); }
  }
  return <div className="community-page community-narrow"><Link className="community-link" href="/forum">Kembali ke forum</Link>{loading ? <p role="status">Memuat diskusi…</p> : error ? <div role="alert" className="community-alert"><p>{error}</p><button className="community-button" onClick={() => void load()}>Coba lagi</button></div> : post && <><ForumCard detail post={post} onChange={setPost} onDelete={() => router.replace('/forum')} onDeleting={() => setDeleting(true)} />{!deleting && <section className="community-panel community-stack" id="komentar"><h2>Komentar · {post.commentCount || 0}</h2><form className="community-stack" onSubmit={comment}><label className="community-field">Tambahkan penjelasan atau jawaban<textarea rows={4} required maxLength={10000} disabled={busy || !ready} value={draft.text} onChange={event => setDraft({ text: event.target.value })} /></label><p className="community-muted">Draf komentar tersimpan untuk akun ini pada browser ini.</p><button className="learning-button" disabled={busy || !ready || !draft.text.trim()}>{busy ? 'Mengirim komentar…' : 'Kirim komentar'}</button></form>{storageError && <p role="alert" className="community-alert">{storageError}</p>}{commentError && <div role="alert" className="community-alert"><p>{commentError}</p><button className="community-button" disabled={busy} onClick={() => void loadComments()}>Muat ulang komentar</button></div>}{commentsLoading ? <p role="status">Memuat komentar…</p> : comments.length === 0 ? <p>Belum ada komentar. Mulai dengan penjelasan atau pertanyaan lanjutan.</p> : comments.map(item => <article className="community-comment" key={item.id}><Author user={{ ...item.user, uid: item.data.uid }} seconds={item.data.createdAt?._seconds} /><p className="forum-body">{item.data.text}</p></article>)}</section>}</>}</div>;
}
