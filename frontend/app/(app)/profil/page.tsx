'use client';

import type { Me } from '@api';
import { Camera, LogOut } from 'lucide-react';
import { useRouter } from 'next/navigation';
import { useState } from 'react';
import { useSWRConfig } from 'swr';
import { Avatar } from '@/components/avatar';
import { PostList } from '@/components/post-list';
import { api, useMe } from '@/lib/api';
import { authClient } from '@/lib/auth-client';

export default function ProfilePage() {
  const { data: me, mutate } = useMe();
  const { mutate: mutateAny } = useSWRConfig();
  const router = useRouter();
  const [tab, setTab] = useState<'posts' | 'saved'>('posts');
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function save(form: FormData) {
    setBusy(true);
    setMessage(null);
    try {
      await mutate(await api<Me>('/me', { method: 'PATCH', json: Object.fromEntries(form) }), { revalidate: false });
      setMessage({ ok: true, text: 'Profil disimpan.' });
    } catch (error) {
      setMessage({ ok: false, text: error instanceof Error ? error.message : String(error) });
    } finally {
      setBusy(false);
    }
  }

  async function changeAvatar(file: File | undefined) {
    if (!file) return;
    const form = new FormData();
    form.append('avatar', file);
    try {
      await mutate(await api<Me>('/me/avatar', { form }), { revalidate: false });
      setMessage({ ok: true, text: 'Foto profil diganti.' });
    } catch (error) {
      setMessage({ ok: false, text: error instanceof Error ? error.message : String(error) });
    }
  }

  async function signOut() {
    await authClient.signOut();
    // Drop every cached response so the next account starts clean.
    await mutateAny(() => true, undefined, { revalidate: false });
    router.replace('/');
  }

  if (!me) return null;
  return (
    <div className="mx-auto grid max-w-3xl gap-8">
      <section className="panel p-5 sm:p-7">
        <div className="flex items-center gap-4">
          <label className="group relative cursor-pointer" title="Ganti foto profil">
            <Avatar name={me.name} image={me.image} size={72} />
            <span className="absolute right-0 bottom-0 rounded-full bg-teal p-1.5 text-white group-hover:bg-teal-dark"><Camera size={14} aria-hidden /></span>
            <input type="file" accept="image/png,image/jpeg" className="sr-only" aria-label="Ganti foto profil" onChange={(event) => changeAvatar(event.target.files?.[0])} />
          </label>
          <div className="min-w-0">
            <h1 className="truncate text-xl font-semibold">{me.name}</h1>
            <p className="truncate text-sm text-muted">{me.email}{me.role === 'admin' ? ', admin' : ''}</p>
          </div>
          <button type="button" onClick={signOut} className="btn-ghost ml-auto"><LogOut size={16} aria-hidden />Keluar</button>
        </div>

        <form action={save} className="mt-6 grid gap-4 sm:grid-cols-2">
          <label className="field sm:col-span-2">Nama<input name="name" defaultValue={me.name} className="input" minLength={2} maxLength={100} required /></label>
          <label className="field">NIM (opsional)<input name="nim" defaultValue={me.nim ?? ''} className="input" inputMode="numeric" pattern="\d*" maxLength={20} /></label>
          <label className="field">Institusi (opsional)<input name="institution" defaultValue={me.institution ?? ''} className="input" maxLength={120} placeholder="Universitas Syiah Kuala" /></label>
          {message && <p className={`sm:col-span-2 ${message.ok ? 'notice-ok' : 'notice-error'}`} role="status">{message.text}</p>}
          <button className="btn-primary justify-self-start" disabled={busy}>{busy ? 'Menyimpan…' : 'Simpan profil'}</button>
        </form>
      </section>

      <section>
        <div className="flex gap-1 border-b border-line" role="tablist">
          {([['posts', 'Postingan saya'], ['saved', 'Disimpan']] as const).map(([value, label]) => (
            <button key={value} type="button" role="tab" aria-selected={tab === value} onClick={() => setTab(value)}
              className="-mb-px border-b-2 border-transparent px-4 py-2.5 text-sm font-semibold text-muted aria-selected:border-teal aria-selected:text-teal">
              {label}
            </button>
          ))}
        </div>
        <div className="mt-4" role="tabpanel">
          {tab === 'posts'
            ? <PostList path={`/posts?author=${me.id}`} empty="Kamu belum menulis postingan." />
            : <PostList path="/me/bookmarks" empty="Belum ada postingan yang kamu simpan." />}
        </div>
      </section>
    </div>
  );
}
