'use client';

import type { Comment, PostDetail } from '@api';
import { ArrowLeft, Bookmark, Heart, Trash2 } from 'lucide-react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { useState } from 'react';
import { useSWRConfig } from 'swr';
import { Avatar } from '@/components/avatar';
import { api, useApi, useMe } from '@/lib/api';
import { timeAgo } from '@/lib/format';

export default function PostPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();
  const { mutate: mutateAny } = useSWRConfig();
  const { data: me } = useMe();
  const { data: post, error, mutate } = useApi<PostDetail>(`/posts/${id}`);
  const { data: comments, mutate: setComments } = useApi<Comment[]>(`/posts/${id}/comments`);
  const [failure, setFailure] = useState('');
  const [sending, setSending] = useState(false);

  const canDelete = (authorId: string) => me?.id === authorId || me?.role === 'admin';
  const refreshLists = () => mutateAny((key) => typeof key === 'string' && (key.startsWith('/posts?') || key.startsWith('/me/bookmarks')));

  async function toggle(kind: 'like' | 'bookmark', on: boolean) {
    setFailure('');
    try {
      await mutate(await api<PostDetail>(`/posts/${id}/${kind}`, { method: on ? 'DELETE' : 'PUT' }), { revalidate: false });
      refreshLists();
    } catch (problem) {
      setFailure(problem instanceof Error ? problem.message : String(problem));
    }
  }

  async function removePost() {
    if (!confirm('Hapus postingan ini beserta komentarnya? Tindakan ini tidak bisa dibatalkan.')) return;
    await api(`/posts/${id}`, { method: 'DELETE' });
    await refreshLists();
    router.push('/forum');
  }

  async function addComment(form: FormData) {
    setSending(true);
    setFailure('');
    try {
      const comment = await api<Comment>(`/posts/${id}/comments`, { json: { body: form.get('body') } });
      await setComments((current) => [...(current ?? []), comment], { revalidate: false });
      mutate();
      refreshLists();
    } catch (problem) {
      setFailure(problem instanceof Error ? problem.message : String(problem));
    } finally {
      setSending(false);
    }
  }

  async function removeComment(commentId: number) {
    if (!confirm('Hapus komentar ini?')) return;
    await api(`/comments/${commentId}`, { method: 'DELETE' });
    await setComments((current) => current?.filter((comment) => comment.id !== commentId), { revalidate: false });
    mutate();
  }

  if (error) return <p className="notice-error">{error.message}</p>;
  if (!post) return <p className="text-muted" role="status">Memuat postingan…</p>;

  return (
    <div className="mx-auto max-w-3xl">
      <Link href="/forum" className="inline-flex items-center gap-1 text-sm font-semibold text-muted hover:text-teal"><ArrowLeft size={16} aria-hidden />Forum</Link>

      <article className="panel mt-3 p-5 sm:p-7">
        <header className="flex items-center gap-3">
          <Avatar name={post.author.name} image={post.author.image} size={40} />
          <div className="text-sm">
            <Link href={`/pengguna/${post.author.id}`} className="font-semibold hover:text-teal">{post.author.name}</Link>
            {post.author.role === 'admin' && <span className="ml-2 rounded bg-mint-soft px-1.5 text-xs font-semibold text-teal">Admin</span>}
            <p className="text-muted">{timeAgo(post.createdAt)}</p>
          </div>
          {post.chapter && <Link href={`/materi/${post.chapter}`} className="ml-auto rounded-full bg-paper px-3 py-1 text-xs font-semibold hover:text-teal">Bab {Number(post.chapter.slice(4))}</Link>}
        </header>
        <h1 className="mt-5 text-xl font-semibold md:text-2xl">{post.title}</h1>
        <p className="mt-3 whitespace-pre-wrap">{post.body}</p>
        {post.images.length > 0 && (
          <div className="mt-5 grid gap-3 sm:grid-cols-2">
            {post.images.map((src) => (
              <a key={src} href={src} target="_blank" rel="noreferrer"><img src={src} alt="Lampiran postingan" className="max-h-96 w-full rounded-lg border border-line object-contain" /></a>
            ))}
          </div>
        )}
        <footer className="mt-6 flex flex-wrap gap-2 border-t border-line pt-4">
          <button type="button" onClick={() => toggle('like', post.liked)} aria-pressed={post.liked} className="btn-ghost aria-pressed:text-teal">
            <Heart size={18} aria-hidden className={post.liked ? 'fill-teal' : undefined} />{post.likeCount} suka
          </button>
          <button type="button" onClick={() => toggle('bookmark', post.bookmarked)} aria-pressed={post.bookmarked} className="btn-ghost aria-pressed:text-teal">
            <Bookmark size={18} aria-hidden className={post.bookmarked ? 'fill-teal' : undefined} />{post.bookmarked ? 'Tersimpan' : 'Simpan'}
          </button>
          {canDelete(post.author.id) && (
            <button type="button" onClick={removePost} className="btn-ghost ml-auto hover:text-danger"><Trash2 size={18} aria-hidden />Hapus</button>
          )}
        </footer>
      </article>

      {failure && <p className="notice-error mt-4" role="alert">{failure}</p>}

      <section className="mt-8">
        <h2 className="text-lg font-semibold">{post.commentCount} komentar</h2>
        <ul className="mt-4 grid gap-3">
          {comments?.map((comment) => (
            <li key={comment.id} className="flex gap-3">
              <Avatar name={comment.author.name} image={comment.author.image} size={32} />
              <div className="panel flex-1 px-4 py-3">
                <p className="text-sm">
                  <Link href={`/pengguna/${comment.author.id}`} className="font-semibold hover:text-teal">{comment.author.name}</Link>
                  <span className="ml-2 text-muted">{timeAgo(comment.createdAt)}</span>
                  {canDelete(comment.author.id) && (
                    <button type="button" onClick={() => removeComment(comment.id)} className="float-right text-muted hover:text-danger" aria-label="Hapus komentar">
                      <Trash2 size={16} aria-hidden />
                    </button>
                  )}
                </p>
                <p className="mt-1 whitespace-pre-wrap">{comment.body}</p>
              </div>
            </li>
          ))}
        </ul>
        <form action={addComment} className="mt-4 grid gap-2">
          <label className="sr-only" htmlFor="komentar">Komentar</label>
          <textarea id="komentar" name="body" required maxLength={2000} rows={3} placeholder="Tulis komentar…" className="input" />
          <button className="btn-primary justify-self-end" disabled={sending}>{sending ? 'Mengirim…' : 'Kirim komentar'}</button>
        </form>
      </section>
    </div>
  );
}
