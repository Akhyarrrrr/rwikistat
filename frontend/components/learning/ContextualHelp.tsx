"use client";
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import '@/app/community.css';
import { useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { UserAuth } from '@/app/context/authContext';
import { communityApi, errorMessage } from '@/components/community/api';
import { contextLabels, contextLimits, reviewedContext } from '@/components/community/reviewed-context.mjs';

export interface HelpContext {
  lessonId?: string;
  lessonTitle?: string;
  question?: string;
  code?: string;
  error?: string;
}
const labels: Record<keyof HelpContext, string> = contextLabels;
const limits: Record<keyof HelpContext, number> = contextLimits;

function ReviewedHelp(context: HelpContext) {
  const { user } = UserAuth();
  const [values, setValues] = useState(context);
  const [included, setIncluded] = useState(() => Object.fromEntries(Object.entries(context).map(([key, value]) => [key, Boolean(value)])));
  const [message, setMessage] = useState('');
  const [response, setResponse] = useState('');
  const [sentMessage, setSentMessage] = useState('');
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);

  async function submit(event: FormEvent) {
    event.preventDefault();
    if (lock.current || !message.trim()) return;
    lock.current = true;
    setBusy(true);
    setError('');
    try {
      const result = await communityApi<{ response: string }>('/api/chatbot/chat', {
        method: 'POST',
        body: JSON.stringify({ userMessage: message.trim(), ...reviewedContext(values, included) }),
      });
      setSentMessage(message.trim());
      setResponse(result.response);
    } catch (failure) {
      setError(errorMessage(failure));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return <aside className="contextual-help">
    <details>
      <summary>Butuh penjelasan dari tutor AI?</summary>
      {!user ? <p><Link className="community-link" href="/signin">Masuk</Link> untuk bertanya. Anda tetap bisa membaca materi tanpa akun.</p> : <form onSubmit={submit}>
        <p className="community-muted">Tinjau, ubah, atau lepas konteks berikut sebelum mengirim. Hanya bagian yang dicentang dikirim bersama pertanyaan Anda.</p>
        <p className="community-muted">AI juga memakai kembali hingga 10 pasangan pertanyaan dan jawaban terakhir dari akun Anda. Lampiran konteks lama tidak dikirim ulang; konteks baru hanya disertakan sesuai pilihan yang Anda tinjau di sini.</p>
        {(Object.keys(context) as (keyof HelpContext)[]).filter(key => context[key]).map(key => {
          const length = values[key]?.length || 0;
          return <div className="community-stack" key={key}>
            <label className="community-actions">
              <input type="checkbox" checked={included[key] || false} disabled={busy} onChange={event => setIncluded({ ...included, [key]: event.target.checked })} />
              Sertakan {labels[key].toLowerCase()}
            </label>
            {included[key] && <label className="community-field">
              {labels[key]}
              <textarea rows={key === 'code' ? 6 : 2} maxLength={limits[key]} value={values[key] || ''} disabled={busy} onChange={event => setValues({ ...values, [key]: event.target.value })} />
              <small>{length} / {limits[key]} karakter. {length > limits[key] && 'Teks ditampilkan lengkap. Ringkas atau lepas bagian ini agar dapat dikirim.'}</small>
            </label>}
          </div>;
        })}
        <label className="community-field">
          Pertanyaan Anda
          <textarea required maxLength={8000} value={message} disabled={busy} onChange={event => setMessage(event.target.value)} placeholder="Jelaskan bagian yang belum Anda pahami." />
        </label>
        {error && <p className="community-alert" role="alert">{error} Pertanyaan tetap ada di formulir. Coba kirim kembali.</p>}
        <button className="learning-button" disabled={busy || !message.trim()}>{busy ? 'Menunggu jawaban AI…' : 'Kirim pertanyaan dan konteks terpilih'}</button>
        <p className="community-muted">Jawaban AI membantu memahami materi. Penilaian latihan tetap menggunakan pemeriksa R.</p>
        {response && <section className="community-stack" aria-live="polite">
          <h3>Jawaban tutor AI</h3>
          <p className="community-muted">Pertanyaan terkirim: {sentMessage}</p>
          <div className="community-chat-answer learning-prose"><ReactMarkdown remarkPlugins={[remarkGfm]}>{response}</ReactMarkdown></div>
          <Link className="community-link" href="/chatbot">Buka riwayat percakapan</Link>
        </section>}
      </form>}
    </details>
  </aside>;
}

export default function ContextualHelp(context: HelpContext) {
  return <ReviewedHelp key={JSON.stringify(context)} {...context} />;
}
