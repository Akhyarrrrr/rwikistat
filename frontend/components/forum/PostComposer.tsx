"use client";
import { useEffect, useRef, useState, type FormEvent } from 'react';
import Image from '@/components/SafeImage';
import { communityApi, errorMessage } from '@/components/community/api';
import useSavedDraft from '@/components/community/useSavedDraft';
import { validateImages } from './model.mjs';

export default function PostComposer({ uid, onPosted }: { uid: string; onPosted: (id: string) => void }) {
  const { draft, setDraft, ready, storageError } = useSavedDraft(`rwikistat:forum:${uid}`, { title: '', topics: '', imageNames: [] as string[] });
  const [files, setFiles] = useState<File[]>([]);
  const [previews, setPreviews] = useState<string[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const lock = useRef(false);
  useEffect(() => { const urls = files.map(file => URL.createObjectURL(file)); setPreviews(urls); return () => urls.forEach(url => URL.revokeObjectURL(url)); }, [files]);
  async function submit(event: FormEvent) {
    event.preventDefault();
    if (lock.current || !ready) return;
    const invalid = validateImages(files);
    if (invalid) { setError(invalid); return; }
    lock.current = true; setBusy(true); setError('');
    try {
      const body = new FormData(); body.append('title', draft.title.trim()); body.append('topics', draft.topics.trim()); files.forEach(file => body.append('images', file));
      const result = await communityApi<{ id: string }>('/api/forum', { method: 'POST', body });
      setDraft({ title: '', topics: '', imageNames: [] }); setFiles([]); onPosted(result.id);
    } catch (failure) { setError(errorMessage(failure)); }
    finally { lock.current = false; setBusy(false); }
  }
  return <details className="community-panel" id="tulis-diskusi"><summary className="community-link">Tulis pertanyaan baru</summary><form className="community-stack" onSubmit={submit}><p className="community-muted">Teks draf tersimpan otomatis untuk akun ini pada browser ini.</p><label className="community-field">Judul pertanyaan<input required maxLength={200} value={draft.title} disabled={busy || !ready} onChange={event => setDraft({ ...draft, title: event.target.value })} placeholder="Bagian mana yang ingin Anda pahami?" /></label><label className="community-field">Penjelasan<textarea required maxLength={50000} rows={6} value={draft.topics} disabled={busy || !ready} onChange={event => setDraft({ ...draft, topics: event.target.value })} placeholder="Sertakan data, kode yang dicoba, dan hasil yang diharapkan." /></label><label className="community-field">Lampiran gambar<small>Maksimal 3 PNG/JPEG, masing-masing 5 MB.</small><input type="file" accept="image/png,image/jpeg" multiple disabled={busy} onChange={event => { const next = Array.from(event.target.files || []); const invalid = validateImages(next); setError(invalid); if (!invalid) { setFiles(next); setDraft({ ...draft, imageNames: next.map(file => file.name) }); } event.target.value = ''; }} /></label>{draft.imageNames.length > 0 && files.length === 0 && <p className="community-notice">Lampiran sebelumnya: {draft.imageNames.join(', ')}. File gambar tidak tersimpan dalam draf. Pilih ulang sebelum mengirim, atau kirim tanpa lampiran.</p>}{files.map((file, index) => <div key={`${file.name}-${index}`} className="forum-file"><span>{previews[index] && <Image unoptimized src={previews[index]} width={96} height={72} alt={`Pratinjau ${file.name}`} />}{file.name}</span><button className="community-button" type="button" disabled={busy} onClick={() => { const next = files.filter((_, i) => i !== index); setFiles(next); setDraft({ ...draft, imageNames: next.map(item => item.name) }); }}>Lepas gambar</button></div>)}{(error || storageError) && <p role="alert" className="community-alert">{error || storageError}</p>}<div className="community-actions"><button className="learning-button" disabled={busy || !ready || !draft.title.trim() || !draft.topics.trim()}>{busy ? 'Mengirim pertanyaan…' : 'Kirim pertanyaan'}</button><button className="community-button" type="button" disabled={busy} onClick={() => { if (window.confirm('Hapus teks dan lampiran draf ini?')) { setDraft({ title: '', topics: '', imageNames: [] }); setFiles([]); } }}>Hapus draf</button></div></form></details>;
}
