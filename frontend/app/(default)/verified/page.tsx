"use client";
import { useCallback, useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { UserAuth } from '@/app/context/authContext';
import { communityApi, errorMessage } from '@/components/community/api';
interface ManagedUser { id: string; data: { displayName: string; email: string; nim?: string; verified?: boolean; role?: string } }
export default function ManageUsers() {
  const { user } = UserAuth();
  const [users, setUsers] = useState<ManagedUser[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [busy, setBusy] = useState('');
  const lock = useRef(false);
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setUsers(await communityApi<ManagedUser[]>('/api/user')); }
    catch (failure) { setError(errorMessage(failure)); }
    finally { setLoading(false); }
  }, []);
  useEffect(() => { void load(); }, [load]);
  async function action(item: ManagedUser, remove: boolean) {
    if (lock.current || remove && !window.confirm(`Hapus akun “${item.data.displayName}” (${item.data.email})? Pengguna ini tidak dapat masuk kembali dengan akun tersebut. Tindakan ini tidak dapat dibatalkan.`)) return;
    lock.current = true; setBusy(item.id); setError(''); setNotice('');
    try {
      await communityApi(`/api/user/${encodeURIComponent(item.id)}`, { method: remove ? 'DELETE' : 'POST', ...(remove ? {} : { body: '{}' }) });
      setUsers(current => remove ? current.filter(row => row.id !== item.id) : current.map(row => row.id === item.id ? { ...row, data: { ...row.data, verified: true } } : row));
      setNotice(remove ? 'Akun berhasil dihapus.' : 'Pengguna berhasil diverifikasi.');
    } catch (failure) { setError(errorMessage(failure)); }
    finally { lock.current = false; setBusy(''); }
  }
  const filtered = users.filter(item => `${item.data.displayName} ${item.data.email} ${item.data.nim || ''}`.toLowerCase().includes(search.toLowerCase()));
  return <div className="community-page"><header className="community-heading"><div><h1>Kelola pengguna</h1><p>Verifikasi anggota dan buat akun melalui layanan admin. Sesi admin tetap aktif saat akun dibuat.</p></div><Link className="learning-button" href="/verified/addUser">Tambah pengguna</Link></header><label className="community-field">Cari nama, email, atau NPM<input type="search" value={search} onChange={event => setSearch(event.target.value)} /></label>{error && <div role="alert" className="community-alert"><p>{error}</p><button className="community-button" disabled={!!busy} onClick={() => void load()}>Muat ulang pengguna</button></div>}{notice && <p role="status" className="community-notice">{notice}</p>}{loading ? <p role="status">Memuat pengguna…</p> : filtered.length === 0 ? <p>Tidak ada pengguna yang cocok dengan pencarian ini.</p> : <div className="community-panel community-table"><table><thead><tr><th scope="col">Pengguna</th><th scope="col">Status</th><th scope="col">Tindakan</th></tr></thead><tbody>{filtered.map(item => <tr key={item.id}><td><Link className="community-link" href={`/userId/${encodeURIComponent(item.id)}`}>{item.data.displayName}</Link><p className="community-muted">{item.data.email}</p>{item.data.nim && <p className="community-muted">NPM {item.data.nim}</p>}</td><td>{item.data.role === 'admin' ? 'Admin' : 'Anggota'}<br />{item.data.verified ? 'Terverifikasi' : 'Belum diverifikasi'}</td><td><div className="community-actions">{!item.data.verified && <button className="community-button" disabled={!!busy} onClick={() => void action(item, false)}>{busy === item.id ? 'Memproses…' : 'Verifikasi'}</button>}<button className="community-danger" disabled={!!busy || item.id === user?.uid} onClick={() => void action(item, true)}>{busy === item.id ? 'Memproses…' : item.id === user?.uid ? 'Akun Anda' : 'Hapus akun'}</button></div></td></tr>)}</tbody></table></div>}</div>;
}
