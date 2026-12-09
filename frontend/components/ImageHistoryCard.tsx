"use client";
import { useEffect, useRef, useState } from 'react';
import { apiFetch } from '@/lib/api';
import config from '@/config.js';
import Image from '@/components/SafeImage';

interface HistoryCardProps { id: number | string; onDelete?: (id: number | string) => void; imageName: string; imageUrl: string; status?: string; cleanupNotice?: string }
export default function ImageHistoryCard({ id, imageName, onDelete, status = 'ready', cleanupNotice }: HistoryCardProps) {
  const ready = status === 'ready';
  const [open, setOpen] = useState(false);
  const [url, setUrl] = useState('');
  const [previewError, setPreviewError] = useState('');
  const [error, setError] = useState('');
  const [retry, setRetry] = useState(0);
  const [busy, setBusy] = useState('');
  const lock = useRef(false);
  useEffect(() => {
    if (!open || !ready) return;
    let active = true, objectUrl = '';
    setUrl(''); setPreviewError('');
    apiFetch(`${config.API_URL}/api/history/download/${encodeURIComponent(id)}`).then(response => response.blob()).then(blob => { objectUrl = URL.createObjectURL(blob); if (active) setUrl(objectUrl); else URL.revokeObjectURL(objectUrl); }).catch(failure => { if (active) setPreviewError(failure instanceof Error ? failure.message : 'Gambar belum dapat dimuat.'); });
    return () => { active = false; if (objectUrl) URL.revokeObjectURL(objectUrl); };
  }, [id, open, ready, retry]);
  async function download() {
    if (lock.current || !ready) return;
    lock.current = true; setBusy('download'); setError('');
    try {
      const response = await apiFetch(`${config.API_URL}/api/history/download/${encodeURIComponent(id)}`);
      const blob = await response.blob(); const objectUrl = URL.createObjectURL(blob);
      const anchor = document.createElement('a'); anchor.href = objectUrl; anchor.download = imageName.toLowerCase().endsWith('.png') ? imageName : `${imageName}.png`;
      document.body.appendChild(anchor); anchor.click(); anchor.remove(); setTimeout(() => URL.revokeObjectURL(objectUrl), 1000);
    } catch (failure) { setError(failure instanceof Error ? failure.message : 'Gambar belum dapat diunduh. Coba lagi.'); }
    finally { lock.current = false; setBusy(''); }
  }
  async function remove() {
    if (lock.current || !window.confirm(`Hapus ${ready ? 'grafik' : 'file belum selesai'} “${imageName}”? File ini tidak dapat dipulihkan.`)) return;
    lock.current = true; setBusy('delete'); setError('');
    try { await apiFetch(`${config.API_URL}/api/history/delete/${encodeURIComponent(id)}`, { method: 'DELETE' }); onDelete?.(id); }
    catch (failure) { setError(failure instanceof Error ? failure.message : 'Penghapusan belum selesai. Coba hapus kembali.'); }
    finally { lock.current = false; setBusy(''); }
  }
  return <article className="community-panel community-stack"><h2>{imageName}</h2>{!ready && <p className="community-notice" role="status">{cleanupNotice || 'Penyimpanan gambar belum selesai. Hapus file sebelum mencoba lagi.'}</p>}<div className="community-actions">{ready && <><button className="community-button" aria-expanded={open} disabled={!!busy} onClick={() => setOpen(value => !value)}>{open ? 'Tutup pratinjau' : 'Lihat'}</button><button className="community-button" disabled={!!busy} onClick={() => void download()}>{busy === 'download' ? 'Mengunduh…' : 'Unduh gambar'}</button></>}<button className="community-danger" disabled={!!busy} onClick={() => void remove()}>{busy === 'delete' ? 'Menghapus…' : ready ? 'Hapus grafik' : 'Hapus file belum selesai'}</button></div>{open && ready && (previewError ? <div className="community-alert" role="alert"><p>{previewError}</p><button className="community-button" onClick={() => setRetry(value => value + 1)}>Coba muat gambar</button></div> : url ? <div className="forum-media"><Image unoptimized src={url} width={800} height={600} alt={imageName} /></div> : <p role="status">Memuat gambar…</p>)}{error && <p role="alert" className="community-alert">{error}</p>}</article>;
}
