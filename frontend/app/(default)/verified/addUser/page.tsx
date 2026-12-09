"use client";
import { useRef, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { communityApi, errorMessage } from '@/components/community/api';
export default function AddUser() {
  const [fields, setFields] = useState({ nama: '', nim: '', password: '', foto: '' });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [notice, setNotice] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const lock = useRef(false);
  async function submit(event: FormEvent) {
    event.preventDefault(); if (lock.current) return;
    lock.current = true; setBusy(true); setError(''); setNotice('');
    try {
      await communityApi('/api/user', { method: 'POST', body: JSON.stringify(fields) });
      setNotice(`Akun ${fields.nama} berhasil dibuat dengan email ${fields.nim}@example.com. Sesi admin Anda tetap aktif.`);
      setFields({ nama: '', nim: '', password: '', foto: '' });
    } catch (failure) { setError(errorMessage(failure)); }
    finally { lock.current = false; setBusy(false); }
  }
  return <div className="community-page community-narrow"><Link className="community-link" href="/verified">Kembali ke pengguna</Link><header><h1>Tambah pengguna</h1><p>Akun NPM memakai alamat masuk NPM@example.com. Untuk akun email pribadi, pengguna dapat mendaftar sendiri dari halaman masuk.</p></header><form className="community-panel community-stack" onSubmit={submit}><label className="community-field">Nama pengguna<input required minLength={2} maxLength={100} value={fields.nama} disabled={busy} onChange={event => setFields({ ...fields, nama: event.target.value })} autoComplete="off" /></label><label className="community-field">NPM<input required pattern="[0-9]{13}" minLength={13} maxLength={13} inputMode="numeric" value={fields.nim} disabled={busy} onChange={event => setFields({ ...fields, nim: event.target.value })} /><small>13 digit. Email masuk: {fields.nim || 'NPM'}@example.com</small></label><label className="community-field">Kata sandi awal<input required minLength={8} maxLength={128} type={showPassword ? 'text' : 'password'} autoComplete="new-password" value={fields.password} disabled={busy} onChange={event => setFields({ ...fields, password: event.target.value })} /><small>Minimal 8 karakter. Berikan langsung kepada pemilik akun.</small></label><label className="community-actions"><input type="checkbox" checked={showPassword} onChange={event => setShowPassword(event.target.checked)} />Tampilkan kata sandi</label><label className="community-field">URL foto, opsional<input type="url" maxLength={2048} value={fields.foto} disabled={busy} onChange={event => setFields({ ...fields, foto: event.target.value })} /></label>{error && <p role="alert" className="community-alert">{error} Periksa formulir lalu coba kembali.</p>}{notice && <p role="status" className="community-notice">{notice}</p>}<button className="learning-button" disabled={busy}>{busy ? 'Membuat akun…' : 'Buat akun pengguna'}</button></form></div>;
}
