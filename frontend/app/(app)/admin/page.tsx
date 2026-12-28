'use client';

import { Search } from 'lucide-react';
import { useState } from 'react';
import useSWR from 'swr';
import { Avatar } from '@/components/avatar';
import { Pager } from '@/components/pager';
import { useMe } from '@/lib/api';
import { authClient } from '@/lib/auth-client';
import { authMessage } from '@/lib/auth-errors';

const PAGE_SIZE = 20;

async function listUsers(search: string, page: number) {
  const { data, error } = await authClient.admin.listUsers({
    query: {
      limit: PAGE_SIZE,
      offset: (page - 1) * PAGE_SIZE,
      sortBy: 'createdAt',
      sortDirection: 'desc',
      ...(search ? { searchField: 'email' as const, searchOperator: 'contains' as const, searchValue: search } : {}),
    },
  });
  if (error) throw new Error(authMessage(error));
  return data;
}

export default function AdminPage() {
  const { data: me } = useMe();
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [failure, setFailure] = useState('');
  const isAdmin = me?.role === 'admin';
  const { data, error, mutate } = useSWR(isAdmin ? ['admin-users', search, page] : null, () => listUsers(search, page));

  async function act(run: () => Promise<{ error: { code?: string; message?: string; status?: number } | null }>) {
    setFailure('');
    const { error } = await run();
    if (error) setFailure(authMessage(error));
    await mutate();
  }

  if (me && !isAdmin) return <p className="notice-error">Halaman ini khusus admin.</p>;
  return (
    <>
      <h1 className="text-2xl font-semibold md:text-3xl">Kelola pengguna</h1>
      <p className="mt-1 text-muted">Jadikan admin, atau blokir akun yang menyalahgunakan forum. Untuk menghapus postingan, buka postingannya langsung.</p>

      <form role="search" className="relative mt-6 max-w-md" onSubmit={(event) => {
        event.preventDefault();
        setSearch(String(new FormData(event.currentTarget).get('q')).trim());
        setPage(1);
      }}>
        <Search size={18} className="pointer-events-none absolute top-3 left-3 text-muted" aria-hidden />
        <input name="q" placeholder="Cari email…" aria-label="Cari email" className="input pl-10" />
      </form>

      {(error || failure) && <p className="notice-error mt-4" role="alert">{failure || error?.message}</p>}

      <ul className="mt-6 grid gap-2">
        {data?.users.map((user) => {
          const self = user.id === me?.id;
          const admin = user.role === 'admin';
          return (
            <li key={user.id} className="panel flex flex-wrap items-center gap-3 p-4">
              <Avatar name={user.name} image={user.image ?? null} />
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">
                  {user.name}
                  {admin && <span className="ml-2 rounded bg-mint-soft px-1.5 text-xs text-teal">Admin</span>}
                  {user.banned && <span className="ml-2 rounded bg-danger/10 px-1.5 text-xs text-danger">Diblokir</span>}
                  {!user.emailVerified && <span className="ml-2 rounded bg-paper px-1.5 text-xs text-muted">Belum verifikasi</span>}
                </p>
                <p className="truncate text-sm text-muted">{user.email}</p>
              </div>
              {!self && (
                <div className="flex gap-2">
                  <button type="button" className="btn-secondary py-1.5" onClick={() => {
                    if (confirm(admin ? `Cabut hak admin ${user.name}?` : `Jadikan ${user.name} admin? Admin bisa menghapus postingan siapa pun.`)) {
                      act(() => authClient.admin.setRole({ userId: user.id, role: admin ? 'user' : 'admin' }));
                    }
                  }}>{admin ? 'Cabut admin' : 'Jadikan admin'}</button>
                  {user.banned ? (
                    <button type="button" className="btn-secondary py-1.5" onClick={() => act(() => authClient.admin.unbanUser({ userId: user.id }))}>Buka blokir</button>
                  ) : (
                    <button type="button" className="btn-danger py-1.5" onClick={() => {
                      const reason = prompt(`Blokir ${user.name}? Tulis alasannya:`);
                      if (reason !== null) act(() => authClient.admin.banUser({ userId: user.id, banReason: reason || undefined }));
                    }}>Blokir</button>
                  )}
                </div>
              )}
            </li>
          );
        })}
      </ul>
      {data && <Pager page={page} totalPages={Math.ceil(data.total / PAGE_SIZE)} onPage={setPage} />}
    </>
  );
}
