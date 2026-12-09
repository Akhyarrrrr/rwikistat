"use client";
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { UserAuth } from '@/app/context/authContext';
import { communityApi, errorMessage } from '@/components/community/api';
import ImageHistoryCard from '@/components/ImageHistoryCard';
interface HistoryEntry { id: string; data: { url: string; fileName: string; status: string; cleanupNotice?: string } }
export default function HistoryPage() {
  const { user } = UserAuth();
  const [entries, setEntries] = useState<HistoryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const load = useCallback(async () => {
    if (!user) return; setLoading(true); setError('');
    try { setEntries(await communityApi<HistoryEntry[]>(`/api/history/${encodeURIComponent(user.uid)}`)); }
    catch (failure) { setError(errorMessage(failure)); }
    finally { setLoading(false); }
  }, [user]);
  useEffect(() => { void load(); }, [load]);
  return <div className="community-page"><header className="community-heading"><div><h1>Grafik tersimpan</h1><p>Hasil praktik yang Anda simpan tersedia di sini. Pratinjau dan unduhan hanya dapat dibuka oleh akun Anda.</p></div><Link className="community-button" href="/compiler">Buat grafik di R</Link></header>{loading ? <p role="status">Memuat riwayat grafik…</p> : error ? <div role="alert" className="community-alert"><p>{error}</p><button className="community-button" onClick={() => void load()}>Coba lagi</button></div> : entries.length === 0 ? <section className="community-panel"><h2>Belum ada grafik tersimpan</h2><p>Jalankan praktik lalu pilih Simpan grafik agar hasilnya dapat dibuka kembali.</p><Link className="community-link" href="/modul">Buka modul</Link></section> : <div className="community-cards">{entries.map(entry => <ImageHistoryCard key={entry.id} id={entry.id} imageName={entry.data.fileName} imageUrl={entry.data.url} status={entry.data.status} cleanupNotice={entry.data.cleanupNotice} onDelete={id => setEntries(current => current.filter(item => item.id !== id))} />)}</div>}</div>;
}
