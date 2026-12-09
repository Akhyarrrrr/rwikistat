"use client";
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { UserAuth } from '@/app/context/authContext';
import { communityApi, errorMessage } from '@/components/community/api';
import { mediaUrl } from '@/lib/learning';
interface ArchiveModule { id: string; data: { namaModul: string; judulModul: string; pdfPath?: string; deleting?: boolean; cleanupNotice?: string } }
export default function ModuleArchive() {
  const { isAdmin } = UserAuth();
  const [modules, setModules] = useState<ArchiveModule[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState('');
  const lock = useRef(false);
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setModules(await communityApi<ArchiveModule[]>('/api/modul')); }
    catch (failure) { setError(errorMessage(failure)); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  async function remove(item: ArchiveModule) {
    if (lock.current || !window.confirm(`Hapus arsip “${item.data.judulModul}” dan PDF-nya? Pelajaran di katalog belajar tetap tersedia. Arsip ini tidak dapat dipulihkan.`)) return;
    lock.current = true; setBusy(item.id); setError('');
    setModules(current => current.map(row => row.id === item.id ? { ...row, data:{ ...row.data, deleting:true } } : row));
    try { await communityApi(`/api/modul/${encodeURIComponent(item.id)}`, { method: 'DELETE' }); setModules(current => current.filter(row => row.id !== item.id)); }
    catch (failure) { setError(`${errorMessage(failure)} Jika penghapusan belum selesai, coba hapus arsip ini kembali.`); }
    finally { lock.current = false; setBusy(''); }
  }
  return <div className="community-page"><header className="community-heading"><div><h1>Modul Statistika</h1></div>{isAdmin && <Link className="community-button" href="/modul/addNew">Tambah Modul</Link>}</header>{error && <div role="alert" className="community-alert"><p>{error}</p><button className="community-button" disabled={!!busy} onClick={() => void load()}>Muat ulang arsip</button></div>}{loading ? <p role="status">Memuat arsip modul…</p> : modules.length === 0 ? <p>Belum ada modul.</p> : <div className="community-cards">{modules.map(item => <article className="community-panel community-stack bg-gradient-to-br from-[#e6f5ee] to-white" key={item.id}><p className="community-muted">{item.data.namaModul}</p><h2>{item.data.deleting ? item.data.judulModul : <Link href={`/modul/${encodeURIComponent(item.id)}`}>{item.data.judulModul}</Link>}</h2>{item.data.deleting && <p role="status" className="community-alert">{item.data.cleanupNotice || 'Penghapusan arsip belum selesai. Coba hapus kembali untuk membersihkan PDF.'}</p>}<div className="community-actions">{!item.data.deleting && <><Link className="community-button" href={`/modul/${encodeURIComponent(item.id)}`}>Baca modul</Link>{item.data.pdfPath && mediaUrl(item.data.pdfPath) && <a className="community-link" href={mediaUrl(item.data.pdfPath)} target="_blank" rel="noreferrer">Buka PDF</a>}</>}{isAdmin && <button className="community-danger" disabled={!!busy} onClick={() => void remove(item)}>{busy === item.id ? 'Menghapus…' : item.data.deleting ? 'Coba hapus kembali' : 'Hapus arsip'}</button>}</div></article>)}</div>}</div>;
}
