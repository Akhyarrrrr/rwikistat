'use client';

import type { Chapter, ChatMessage, ChatQuota, ChatReply } from '@api';
import { SendHorizontal, Sparkles, Trash2, X } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Markdown } from '@/components/markdown';
import { api, useApi } from '@/lib/api';

export default function TutorPage() {
  const params = useSearchParams();
  const router = useRouter();
  const chapterSlug = params.get('bab');
  const sectionId = params.get('bagian');
  const { data: messages, mutate: setMessages } = useApi<ChatMessage[]>('/chat');
  const { data: quota, mutate: setQuota } = useApi<ChatQuota>('/chat/quota');
  const { data: chapter } = useApi<Chapter>(chapterSlug ? `/chapters/${chapterSlug}` : null);
  const section = chapter?.sections.find((item) => item.id === sectionId);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  const end = useRef<HTMLDivElement>(null);

  useEffect(() => {
    end.current?.scrollIntoView({ block: 'end' });
  }, [messages, pending]);

  async function send(event: React.FormEvent) {
    event.preventDefault();
    const message = draft.trim();
    if (!message || pending) return;
    setPending(message);
    setDraft('');
    setError('');
    try {
      const reply = await api<ChatReply>('/chat', { json: { message, chapter: chapterSlug ?? undefined, section: section?.id } });
      await setMessages((current) => [...(current ?? []), reply.question, reply.reply], { revalidate: false });
      await setQuota(reply.quota, { revalidate: false });
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure));
      setDraft(message);
    } finally {
      setPending('');
    }
  }

  async function clear() {
    if (!confirm('Hapus semua percakapan dengan tutor? Kuota hari ini tidak dikembalikan.')) return;
    await api('/chat', { method: 'DELETE' });
    await setMessages([], { revalidate: false });
  }

  return (
    <div className="mx-auto flex min-h-[calc(100dvh-12rem)] max-w-3xl flex-col">
      <div className="flex flex-wrap items-center gap-3">
        <h1 className="text-2xl font-semibold md:text-3xl">Tutor AI</h1>
        {quota && <span className="rounded-full bg-mint-soft px-3 py-1 text-sm font-semibold text-teal">Sisa {quota.remaining}/{quota.limit} hari ini</span>}
        {Boolean(messages?.length) && (
          <button type="button" onClick={clear} className="btn-ghost ml-auto"><Trash2 size={16} aria-hidden />Hapus percakapan</button>
        )}
      </div>
      <p className="mt-1 text-sm text-muted">Jawaban AI bisa keliru, jadi cocokkan dengan buku. Jangan kirim data pribadi seperti NIK atau nomor HP.</p>

      <div className="mt-6 grid flex-1 content-start gap-4" aria-live="polite">
        {messages?.length === 0 && !pending && (
          <div className="panel grid justify-items-center gap-2 p-8 text-center">
            <Sparkles className="text-teal" size={32} aria-hidden />
            <p className="font-semibold">Tanyakan apa saja tentang statistika dan R</p>
            <p className="text-sm text-muted">Contoh: &ldquo;Kapan saya pakai uji t, bukan uji z?&rdquo;</p>
          </div>
        )}
        {messages?.map((message) => <Bubble key={message.id} role={message.role} text={message.content} />)}
        {pending && <Bubble role="user" text={pending} />}
        {pending && <p className="text-sm text-muted" role="status">Tutor sedang menulis jawaban…</p>}
        <div ref={end} />
      </div>

      <form onSubmit={send} className="sticky bottom-20 mt-6 grid gap-2 rounded-2xl border border-line bg-white p-3 shadow-sm md:bottom-4">
        {chapter && (
          <span className="flex items-center gap-2 justify-self-start rounded-full bg-mint-soft px-3 py-1 text-xs font-semibold text-teal">
            Konteks: Bab {chapter.number}{section ? `, ${section.title}` : ''}
            <button type="button" onClick={() => router.replace('/tutor')} aria-label="Hapus konteks bab"><X size={14} aria-hidden /></button>
          </span>
        )}
        {error && <p className="notice-error" role="alert">{error}</p>}
        <div className="flex items-end gap-2">
          <label className="sr-only" htmlFor="pertanyaan">Pertanyaan</label>
          <textarea id="pertanyaan" value={draft} onChange={(event) => setDraft(event.target.value)} rows={2} maxLength={4000}
            onKeyDown={(event) => { if (event.key === 'Enter' && !event.shiftKey) send(event); }}
            placeholder="Tulis pertanyaanmu…" className="input resize-none border-0 focus:ring-0" disabled={quota?.remaining === 0} />
          <button className="btn-primary" disabled={!draft.trim() || Boolean(pending) || quota?.remaining === 0} aria-label="Kirim">
            <SendHorizontal size={18} aria-hidden />
          </button>
        </div>
        {quota?.remaining === 0 && <p className="text-sm text-muted">Kuota hari ini habis. Tutor bisa ditanya lagi besok.</p>}
      </form>
    </div>
  );
}

function Bubble({ role, text }: { role: ChatMessage['role']; text: string }) {
  if (role === 'user') {
    return <p className="max-w-[85%] justify-self-end rounded-2xl rounded-br-sm bg-teal px-4 py-2.5 whitespace-pre-wrap text-white">{text}</p>;
  }
  return <div className="panel rounded-bl-sm px-4 py-1"><Markdown text={text} blockLabel="Teks" /></div>;
}
