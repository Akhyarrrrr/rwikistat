"use client";
import Link from 'next/link';
import { useRef, useState } from 'react';
import Image from '@/components/SafeImage';
import { UserAuth } from '@/app/context/authContext';
import { communityApi, errorMessage } from '@/components/community/api';
import { reactionUpdate } from './model.mjs';
import type { ForumPost, PublicUser } from './types';

export function Author({ user, seconds }: { user: PublicUser; seconds?: number }) {
  return <div className="forum-author"><Image className="community-avatar" src={user.photoURL || '/avatar-test.png'} alt="" width={44} height={44} /><div><Link href={`/userId/${encodeURIComponent(user.uid)}`}>{user.displayName || 'Pengguna'}{user.verified && <span aria-label="Terverifikasi"> · Terverifikasi</span>}</Link>{seconds && <p className="community-muted"><time dateTime={new Date(seconds * 1000).toISOString()}>{new Date(seconds * 1000).toLocaleString('id-ID', { dateStyle: 'medium', timeStyle: 'short' })}</time></p>}</div></div>;
}

export default function ForumCard({ post, detail = false, onChange, onDelete, onDeleting }: { post: ForumPost; detail?: boolean; onChange: (post: ForumPost) => void; onDelete: (id: string) => void; onDeleting?: () => void }) {
  const { user, isAdmin } = UserAuth();
  const lock = useRef(false);
  const [busy, setBusy] = useState('');
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [cleanupPending, setCleanupPending] = useState(false);
  const deleting = post.data.deleting || cleanupPending;
  const liked = (post.data.likedBy || []).includes(user?.uid || '');
  const bookmarked = (post.data.bookmarks || []).includes(user?.uid || '');
  async function react(kind: 'like' | 'bookmark', enabled: boolean) {
    if (lock.current || !user || deleting) return;
    lock.current = true; setBusy(kind); setError('');
    try {
      const action = kind === 'like' ? enabled ? 'like' : 'unlike' : enabled ? 'bookmark' : 'unbookmark';
      await communityApi(`/api/forum/${action}/${encodeURIComponent(post.id)}`, { method: 'POST', body: '{}' });
      onChange(reactionUpdate(post, user.uid, kind, enabled));
    } catch (failure) { setError(errorMessage(failure)); }
    finally { lock.current = false; setBusy(''); }
  }
  async function remove() {
    if (lock.current || !window.confirm(`Hapus diskusi “${post.data.title}” beserta seluruh komentar dan gambarnya? Tindakan ini tidak dapat dibatalkan.`)) return;
    lock.current = true; setBusy('delete'); setError(''); setCleanupPending(true); onDeleting?.();
    try { await communityApi(`/api/forum/${encodeURIComponent(post.id)}`, { method: 'DELETE' }); onDelete(post.id); }
    catch (failure) { setError(errorMessage(failure)); }
    finally { lock.current = false; setBusy(''); }
  }
  if (deleting) return <article className="forum-card" aria-busy={busy === 'delete'}>{detail ? <h1>{post.data.title}</h1> : <h2>{post.data.title}</h2>}<p role="status" className="community-alert">{post.data.cleanupNotice || 'Penghapusan diskusi belum selesai. Coba hapus kembali untuk membersihkan lampiran dan komentar.'}</p>{(user?.uid === post.data.uid || isAdmin) && <button className="community-danger" disabled={!!busy} onClick={() => void remove()}>{busy === 'delete' ? 'Menghapus…' : 'Coba hapus kembali'}</button>}{error && <p role="alert" className="community-alert">{error} Coba hapus kembali.</p>}</article>;
  return <article className="forum-card"><Author user={{ ...post.user, uid: post.data.uid }} seconds={post.data.createdAt?._seconds} /><div className="community-stack">{detail ? <h1>{post.data.title}</h1> : <h2><Link href={`/forum/${encodeURIComponent(post.id)}`}>{post.data.title}</Link></h2>}<p className={`forum-body ${detail ? '' : 'forum-excerpt'}`}>{post.data.topics}</p></div>{post.data.images?.length > 0 && <div className="forum-media">{(detail ? post.data.images : post.data.images.slice(0, 1)).map((url, i) => <a key={url} href={url} target="_blank" rel="noreferrer"><Image unoptimized src={url} width={800} height={600} alt={`Lampiran diskusi ${i + 1}`} /></a>)}</div>}<div className="forum-reactions"><button aria-pressed={liked} disabled={!!busy} onClick={() => void react('like', !liked)}>{busy === 'like' ? 'Menyimpan…' : `${liked ? 'Disukai' : 'Suka'} · ${post.data.likes || 0}`}</button><Link href={`/forum/${encodeURIComponent(post.id)}#komentar`}>{post.commentCount || 0} komentar</Link><button aria-pressed={bookmarked} disabled={!!busy} onClick={() => void react('bookmark', !bookmarked)}>{busy === 'bookmark' ? 'Menyimpan…' : bookmarked ? 'Tersimpan' : 'Simpan'}</button><button disabled={!!busy} onClick={async () => { try { await navigator.clipboard.writeText(`${window.location.origin}/forum/${encodeURIComponent(post.id)}`); setNotice('Tautan disalin.'); } catch { setError('Tautan belum dapat disalin. Salin alamat halaman diskusi dari browser.'); } }}>Salin tautan</button>{(user?.uid === post.data.uid || isAdmin) && <button className="community-danger" disabled={!!busy} onClick={() => void remove()}>{busy === 'delete' ? 'Menghapus…' : 'Hapus diskusi'}</button>}</div>{error && <p role="alert" className="community-alert">{error} Coba tindakan ini kembali.</p>}{notice && <p role="status" className="community-muted">{notice}</p>}</article>;
}
