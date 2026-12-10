'use client';

import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { authClient } from '@/lib/auth-client';
import { authMessage } from '@/lib/auth-errors';

/** `ke` comes from the URL, so only follow it within this site (`/\evil.com` resolves elsewhere). */
function sameOriginPath(value: string | null): string | null {
  if (!value) return null;
  const url = new URL(value, location.origin);
  return url.origin === location.origin ? url.pathname + url.search + url.hash : null;
}

export default function SignInPage() {
  const router = useRouter();
  const next = useSearchParams().get('ke');
  const [error, setError] = useState('');
  const [unverified, setUnverified] = useState('');
  const [resent, setResent] = useState(false);
  const [busy, setBusy] = useState(false);

  async function submit(form: FormData) {
    setBusy(true);
    setError('');
    const email = String(form.get('email'));
    const { error } = await authClient.signIn.email({ email, password: String(form.get('password')) });
    setBusy(false);
    if (!error) {
      // Only paths inside this site, so the link cannot send people elsewhere.
      router.replace(sameOriginPath(next) ?? '/beranda');
      return;
    }
    setError(authMessage(error));
    setUnverified(error.code === 'EMAIL_NOT_VERIFIED' ? email : '');
  }

  async function resend() {
    await authClient.sendVerificationEmail({ email: unverified, callbackURL: '/beranda' });
    setResent(true);
  }

  return (
    <>
      <h1 className="text-2xl font-semibold">Masuk</h1>
      <p className="mt-1 mb-6 text-sm text-muted">Lanjutkan belajar statistika dan R.</p>
      <form action={submit} className="grid gap-4">
        <label className="field">Email<input className="input" name="email" type="email" autoComplete="email" required /></label>
        <label className="field">Password<input className="input" name="password" type="password" autoComplete="current-password" required /></label>
        {error && (
          <div className="notice-error" role="alert">
            {error}
            {unverified && !resent && <button type="button" onClick={resend} className="ml-1 font-semibold underline">Kirim ulang link</button>}
            {resent && <span className="ml-1">Link baru sudah dikirim.</span>}
          </div>
        )}
        <button className="btn-primary" disabled={busy}>{busy ? 'Memproses…' : 'Masuk'}</button>
      </form>
      <div className="mt-6 flex justify-between text-sm">
        <Link href="/lupa-password" className="text-teal hover:underline">Lupa password?</Link>
        <Link href="/daftar" className="font-semibold text-teal hover:underline">Buat akun</Link>
      </div>
    </>
  );
}
