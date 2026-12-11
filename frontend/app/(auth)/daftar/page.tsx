'use client';

import Link from 'next/link';
import { useState } from 'react';
import { authClient } from '@/lib/auth-client';
import { authMessage } from '@/lib/auth-errors';

export default function SignUpPage() {
  const [error, setError] = useState('');
  const [sentTo, setSentTo] = useState('');
  const [busy, setBusy] = useState(false);

  async function submit(form: FormData) {
    setBusy(true);
    setError('');
    const email = String(form.get('email'));
    const { error } = await authClient.signUp.email({
      name: String(form.get('name')).trim(),
      email,
      password: String(form.get('password')),
      callbackURL: '/beranda',
    });
    setBusy(false);
    if (error) setError(authMessage(error));
    else setSentTo(email);
  }

  if (sentTo) {
    return (
      <>
        <h1 className="text-2xl font-semibold">Cek email kamu</h1>
        <p className="mt-3 text-muted">Kami mengirim link aktivasi ke <strong className="text-ink">{sentTo}</strong>. Buka link itu untuk mulai belajar. Tidak ada di kotak masuk? Cek folder spam.</p>
        <Link href="/masuk" className="btn-secondary mt-6 w-full">Ke halaman masuk</Link>
      </>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-semibold">Buat akun</h1>
      <p className="mt-1 mb-6 text-sm text-muted">Gratis untuk semua yang mau belajar statistika.</p>
      <form action={submit} className="grid gap-4">
        <label className="field">Nama<input className="input" name="name" autoComplete="name" minLength={2} maxLength={100} required /></label>
        <label className="field">Email<input className="input" name="email" type="email" autoComplete="email" required /></label>
        <label className="field">
          Password
          <input className="input" name="password" type="password" autoComplete="new-password" minLength={8} required />
          <span className="text-xs font-normal text-muted">Minimal 8 karakter.</span>
        </label>
        {error && <p className="notice-error" role="alert">{error}</p>}
        <button className="btn-primary" disabled={busy}>{busy ? 'Memproses…' : 'Daftar'}</button>
      </form>
      <p className="mt-6 text-sm text-muted">Sudah punya akun? <Link href="/masuk" className="font-semibold text-teal hover:underline">Masuk</Link></p>
    </>
  );
}
