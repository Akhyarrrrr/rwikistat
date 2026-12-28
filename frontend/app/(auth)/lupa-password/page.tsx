'use client';

import Link from 'next/link';
import { useState } from 'react';
import { authClient } from '@/lib/auth-client';
import { authMessage } from '@/lib/auth-errors';

export default function ForgotPasswordPage() {
  const [error, setError] = useState('');
  const [sent, setSent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(form: FormData) {
    setBusy(true);
    setError('');
    const { error } = await authClient.requestPasswordReset({ email: String(form.get('email')), redirectTo: '/reset-password' });
    setBusy(false);
    if (error) setError(authMessage(error));
    else setSent(true);
  }

  return (
    <>
      <h1 className="text-2xl font-semibold">Lupa password</h1>
      {sent ? (
        <p className="notice-ok mt-4">Jika email itu terdaftar, link untuk membuat password baru sudah dikirim. Link berlaku satu jam.</p>
      ) : (
        <>
          <p className="mt-1 mb-6 text-sm text-muted">Masukkan email akunmu. Kami kirim link untuk membuat password baru.</p>
          <form action={submit} className="grid gap-4">
            <label className="field">Email<input className="input" name="email" type="email" autoComplete="email" required /></label>
            {error && <p className="notice-error" role="alert">{error}</p>}
            <button className="btn-primary" disabled={busy}>{busy ? 'Mengirim…' : 'Kirim link'}</button>
          </form>
        </>
      )}
      <Link href="/masuk" className="mt-6 inline-block text-sm text-teal hover:underline">Kembali ke halaman masuk</Link>
    </>
  );
}
