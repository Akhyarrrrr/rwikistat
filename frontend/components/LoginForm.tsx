"use client";

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { UserAuth } from '@/app/context/authContext';
import { publicLearning } from '@/lib/learning';
import { safeLearningReturn } from '@/lib/learning-input.mjs';
import Image from 'next/image';

export default function LoginForm() {
  const { user, loading, emailSignIn } = UserAuth();
  const router = useRouter();
  const [register, setRegister] = useState(false);
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [returnTo, setReturnTo] = useState('/compiler');
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    setReturnTo(safeLearningReturn(params.get('next')));
    setRegister(params.get('mode') === 'register');
  }, []);
  useEffect(() => { if (user && !loading && !submitting) router.replace(returnTo); }, [user, loading, submitting, returnTo, router]);
  const submit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (submitting) return;
    setError(''); setSuccess(''); setSubmitting(true);
    let created = false;
    try {
      if (register) {
        if (name.trim().length < 2) throw new Error('Nama harus berisi setidaknya 2 karakter.');
        await publicLearning('/api/auth/register', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ name: name.trim(), email: email.trim(), password }) });
        created = true;
      }
      const identity = email.trim();
      await emailSignIn(!register && /^\d{13}$/.test(identity) ? identity + '@example.com' : identity, password);
      router.replace(returnTo);
    } catch (failure) {
      if (created) { setRegister(false); setSuccess('Akunmu sudah dibuat. Masuk menggunakan email dan kata sandi yang baru kamu daftarkan.'); }
      const code = (failure as { code?: string }).code;
      setError(code?.startsWith('auth/') ? code === 'auth/too-many-requests' ? 'Terlalu banyak percobaan. Tunggu sebentar, lalu coba lagi.' : code === 'auth/network-request-failed' ? 'Layanan akun belum dapat dihubungi. Periksa koneksi, lalu coba lagi.' : 'Email atau kata sandi belum cocok. Periksa kembali dan coba lagi.' : failure instanceof Error ? failure.message : 'Belum berhasil. Coba lagi.');
    } finally { setSubmitting(false); }
  };
  return <div className="grid min-h-screen md:grid-cols-2">
    <section className="flex flex-col justify-center gap-4 bg-gradient-to-br from-[#00726B] to-[#38B68D] px-10 py-12 text-white">
      <Link href="/" aria-label="Beranda RWikiStat"><Image src="/logo-horizontal.png" alt="RWikiStat" width={160} height={50} className="rounded bg-white p-2"/></Link>
      <h1 className="text-3xl font-bold">Selamat Datang Statistikawan</h1>
      <p>Belajar statistika dan praktik dengan RWikiStat.</p>
    </section>
    <form className="learning-auth mx-auto my-auto w-full max-w-md" onSubmit={submit}><div className="learning-auth-tabs" role="group" aria-label="Akses akun"><button type="button" aria-controls="auth-fields" aria-pressed={!register} disabled={submitting} onClick={() => { setRegister(false); setError(''); }}>Masuk</button><button type="button" aria-controls="auth-fields" aria-pressed={register} disabled={submitting} onClick={() => { setRegister(true); setError(''); }}>Daftar akun</button></div><div id="auth-fields"><h2>{register ? 'Mulai langkah pertamamu' : 'Selamat datang kembali'}</h2><p className="learning-help">{register ? 'Terbuka untuk semua. Gunakan email yang kamu miliki.' : 'Masuk dengan NIM atau email dan kata sandi akun RWikiStat.'}</p>
      {error && <p className="learning-alert" role="alert">{error}</p>}{success && <p className="learning-auth-success" role="status">{success}</p>}
      <fieldset disabled={submitting} style={{ border: 0, padding: 0, margin: 0 }}>{register && <><label htmlFor="auth-name">Nama</label><input id="auth-name" name="name" autoComplete="name" minLength={2} maxLength={100} required value={name} onChange={event => setName(event.target.value)} /></>}
        <label htmlFor="auth-email">{register ? 'Email' : 'NIM atau email'}</label><input id="auth-email" name="email" type={register ? 'email' : 'text'} autoComplete="username" maxLength={254} required value={email} onChange={event => setEmail(event.target.value)} placeholder="nama@contoh.com" />
        <label htmlFor="auth-password">Kata sandi</label><div className="learning-password-row"><input id="auth-password" name="password" type={showPassword ? 'text' : 'password'} autoComplete={register ? 'new-password' : 'current-password'} minLength={register ? 8 : undefined} maxLength={128} required value={password} onChange={event => setPassword(event.target.value)} aria-describedby={register ? 'password-help' : undefined} /><button type="button" aria-label={showPassword ? 'Sembunyikan kata sandi' : 'Tampilkan kata sandi'} aria-pressed={showPassword} onClick={() => setShowPassword(value => !value)}>{showPassword ? 'Sembunyi' : 'Lihat'}</button></div>{register && <p className="learning-help" id="password-help">Gunakan 8–128 karakter.</p>}
        <button type="submit" className="learning-button" disabled={submitting}>{submitting ? 'Memproses…' : register ? 'Buat akun dan mulai belajar' : 'Masuk'}</button>
      </fieldset>
    </div></form>
  </div>;
}
