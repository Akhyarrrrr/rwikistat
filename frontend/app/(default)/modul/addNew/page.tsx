"use client";
import { useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { communityApi, errorMessage } from '@/components/community/api';
export default function AddLegacyModule() {
  const [fields, setFields] = useState({ namaModul: '', judulModul: '', textMarkdown: '', codeSampel: '' });
  const [pdf, setPdf] = useState<File | null>(null);
  const [error, setError] = useState('');
  const [created, setCreated] = useState('');
  const [busy, setBusy] = useState(false);
  const fileInput = useRef<HTMLInputElement>(null);
  const lock = useRef(false);
  async function submit(event: FormEvent) {
    event.preventDefault(); if (lock.current) return;
    if (!pdf) { setError('Pilih berkas PDF untuk arsip ini.'); return; }
    if (pdf.size > 15 * 1024 * 1024 || !pdf.name.toLowerCase().endsWith('.pdf')) { setError('Gunakan PDF dengan ukuran maksimal 15 MB.'); return; }
    lock.current = true; setBusy(true); setError(''); setCreated('');
    try {
      const body = new FormData(); Object.entries(fields).forEach(([name, value]) => body.append(name, value)); body.append('pdfFile', pdf);
      const result = await communityApi<{ id: string }>('/api/modul', { method: 'POST', body });
      setCreated(result.id); setFields({ namaModul: '', judulModul: '', textMarkdown: '', codeSampel: '' }); setPdf(null); if (fileInput.current) fileInput.current.value = '';
    } catch (failure) { setError(errorMessage(failure)); }
    finally { lock.current = false; setBusy(false); }
  }
  return <div className="community-page community-narrow"><Link className="community-link" href="/modul">Kembali ke modul</Link><header><h1>Tambah Modul</h1></header><form className="community-panel community-stack" onSubmit={submit}><label className="community-field">Nama modul<input required maxLength={100} disabled={busy} value={fields.namaModul} onChange={event => setFields({ ...fields, namaModul: event.target.value })} /></label><label className="community-field">Judul modul<input required maxLength={200} disabled={busy} value={fields.judulModul} onChange={event => setFields({ ...fields, judulModul: event.target.value })} /></label><label className="community-field">Berkas PDF<input ref={fileInput} required type="file" accept="application/pdf,.pdf" disabled={busy} onChange={event => setPdf(event.target.files?.[0] || null)} /><small>Maksimal 15 MB. Isi berkas diperiksa oleh server.</small></label><label className="community-field">Bacaan Markdown, opsional<textarea rows={8} maxLength={500000} disabled={busy} value={fields.textMarkdown} onChange={event => setFields({ ...fields, textMarkdown: event.target.value })} /></label><label className="community-field">Contoh kode R, opsional<textarea rows={6} maxLength={500000} disabled={busy} value={fields.codeSampel} onChange={event => setFields({ ...fields, codeSampel: event.target.value })} /></label>{error && <p role="alert" className="community-alert">{error} Isian tetap ada; periksa lalu coba kembali.</p>}{created && <p role="status" className="community-notice">Arsip tersimpan. <Link className="community-link" href={`/modul/${encodeURIComponent(created)}`}>Buka arsip baru</Link></p>}<button className="learning-button" disabled={busy}>{busy ? 'Menyimpan arsip…' : 'Simpan arsip PDF'}</button></form></div>;
}
