'use client';

import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { authClient } from '@/lib/auth-client';
import { authMessage } from '@/lib/auth-errors';

export default function ResetPasswordPage() {
  const params = useSearchParams();
  const token = params.get('token');
  const [error, setError] = useState(params.get('error') ? authMessage({ code: 'INVALID_TOKEN' }) : '');
  const [done, setDone] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(form: FormData) {
    if (!token) return;
    setBusy(true);
    setError('');
    const { error } = await authClient.resetPassword({ token, newPassword: String(form.get('password')) });
    setBusy(false);
    if (error) setError(authMessage(error));
    else setDone(true);
  }

  if (done) {
    return (
      <>
        <h1 className="text-2xl font-semibold">Password diganti</h1>
        <p className="notice-ok mt-4">Silakan masuk dengan password barumu.</p>
        <Link href="/masuk" className="btn-primary mt-6 w-full">Masuk</Link>
      </>
    );
  }

  return (
    <>
      <h1 className="text-2xl font-semibold">Buat password baru</h1>
      {!token ? (
        <p className="notice-error mt-4">{error || 'Link tidak lengkap.'} <Link href="/lupa-password" className="font-semibold underline">Minta link baru</Link></p>
      ) : (
        <form action={submit} className="mt-6 grid gap-4">
          <label className="field">
            Password baru
            <input className="input" name="password" type="password" autoComplete="new-password" minLength={8} required />
            <span className="text-xs font-normal text-muted">Minimal 8 karakter.</span>
          </label>
          {error && <p className="notice-error" role="alert">{error}</p>}
          <button className="btn-primary" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan password'}</button>
        </form>
      )}
    </>
  );
}
