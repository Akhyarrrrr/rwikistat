"use client";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { useCallback, useEffect, useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { UserAuth } from '@/app/context/authContext';
import { communityApi, errorMessage } from '@/components/community/api';
import useSavedDraft from '@/components/community/useSavedDraft';
import { canSendChat } from '@/components/community/chat-state.mjs';
import type { HelpContext } from '@/components/learning/ContextualHelp';

interface Chat { id: string; message: string; response: string; timestamp?: { _seconds: number }; context?: HelpContext }
export default function ChatPage() {
  const { user } = UserAuth();
  const [chats, setChats] = useState<Chat[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const lock = useRef(false);
  const bottom = useRef<HTMLDivElement>(null);
  const { draft, setDraft, ready, storageError } = useSavedDraft(`rwikistat:chat:${user?.uid}`, { message: '' });
  const sendingAllowed = canSendChat({ loading, busy: Boolean(busy), ready, signedIn: Boolean(user), message: draft.message });
  const load = useCallback(async () => {
    if (!user) return;
    setLoading(true); setError('');
    try { setChats(await communityApi<Chat[]>(`/api/chatbot/chats/${encodeURIComponent(user.uid)}`)); }
    catch (failure) { setError(errorMessage(failure)); }
    finally { setLoading(false); }
  }, [user]);
  useEffect(() => { void load(); }, [load]);
  useEffect(() => { bottom.current?.scrollIntoView({ block: 'nearest' }); }, [chats.length, busy]);
  async function send(event: FormEvent) {
    event.preventDefault(); if (lock.current || !sendingAllowed || !user) return;
    const message = draft.message.trim(); lock.current = true; setBusy('send'); setError('');
    try {
      const result = await communityApi<{ response: string }>('/api/chatbot/chat', { method: 'POST', body: JSON.stringify({ userMessage: message }) });
      setChats(current => [...current, { id: `local-${Date.now()}`, message, response: result.response, timestamp: { _seconds: Math.floor(Date.now() / 1000) } }]);
      setDraft({ message: '' });
    } catch (failure) { setError(errorMessage(failure)); }
    finally { lock.current = false; setBusy(''); }
  }
  async function clear() {
    if (lock.current || !user || !window.confirm('Hapus seluruh riwayat percakapan AI untuk akun ini? Percakapan tidak dapat dipulihkan.')) return;
    lock.current = true; setBusy('delete'); setError('');
    try { await communityApi(`/api/chatbot/chats/${encodeURIComponent(user.uid)}`, { method: 'DELETE' }); setChats([]); }
    catch (failure) { setError(errorMessage(failure)); }
    finally { lock.current = false; setBusy(''); }
  }
  return <div className="community-page community-narrow">
    <header className="community-heading"><div><h1>Tutor AI</h1><p>Tanyakan konsep statistika atau cara membaca kode R. Periksa kembali jawaban dengan materi dan praktik.</p></div>{chats.length > 0 && <button className="community-danger" disabled={!!busy || loading} onClick={() => void clear()}>{busy === 'delete' ? 'Menghapus…' : 'Hapus riwayat'}</button>}</header>
    <p className="community-muted">Percakapan tersimpan untuk akun Anda. AI memakai kembali hingga 10 pasangan pertanyaan dan jawaban terakhir. Lampiran konteks lama tidak dikirim ulang. </p>
    <section className="community-panel community-stack" aria-label="Riwayat percakapan">
      {loading ? <p role="status">Memuat percakapan…</p> : chats.length === 0 && !error ? <p>Belum ada percakapan. Mulai dengan konsep atau kode yang ingin Anda pahami.</p> : <div className="community-chat">{chats.map(chat => <article key={chat.id}><p className="community-muted">Anda{chat.timestamp?._seconds ? ` · ${new Date(chat.timestamp._seconds * 1000).toLocaleString('id-ID')}` : ''}</p><p className="community-chat-question forum-body">{chat.message}</p>{chat.context && <details><summary className="community-link">Konteks yang Anda kirim</summary><pre>{Object.entries(chat.context).map(([key, value]) => `${key}: ${value}`).join('\n\n')}</pre></details>}<p className="community-muted">Tutor AI</p><div className="community-chat-answer learning-prose"><ReactMarkdown remarkPlugins={[remarkGfm]}>{chat.response}</ReactMarkdown></div></article>)}<div ref={bottom} /></div>}
      {busy === 'send' && <p role="status">Tutor AI sedang menyiapkan jawaban…</p>}
      {error && <div className="community-alert" role="alert"><p>{error}</p><p>Pertanyaan tetap ada di formulir. Anda dapat mencoba mengirim kembali.</p><button className="community-button" disabled={!!busy || loading} onClick={() => void load()}>Muat ulang riwayat</button></div>}
      <form onSubmit={send} className="community-chat-form community-stack"><label className="community-field">Pertanyaan Anda<textarea required maxLength={8000} value={draft.message} disabled={!!busy || !ready || loading} onChange={event => setDraft({ message: event.target.value })} onFocus={event => event.currentTarget.scrollIntoView({ block: 'nearest' })} placeholder="Misalnya: bagaimana membaca simpangan baku?" /></label><p className="community-muted">Draf tersimpan pada browser ini. Enter membuat baris baru; gunakan tombol Kirim untuk mengirim.</p>{storageError && <p className="community-alert" role="alert">{storageError}</p>}<button className="learning-button" disabled={!sendingAllowed}>{busy === 'send' ? 'Menunggu jawaban…' : 'Kirim pertanyaan'}</button></form>
    </section>
  </div>;
}
