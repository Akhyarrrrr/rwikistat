'use client';

import { usePathname, useRouter } from 'next/navigation';
import { Suspense, useEffect } from 'react';
import { AppShell } from '@/components/app-shell';
import { useMe } from '@/lib/api';

/** Everything inside needs a signed-in user; visitors are sent to the sign-in page. */
export default function AppLayout({ children }: { children: React.ReactNode }) {
  const { data: me, error, mutate } = useMe();
  const router = useRouter();
  const pathname = usePathname();
  const signedOut = error?.status === 401;

  useEffect(() => {
    if (signedOut) router.replace(`/masuk?ke=${encodeURIComponent(pathname)}`);
  }, [signedOut, pathname, router]);

  if (me) return <AppShell me={me}><Suspense>{children}</Suspense></AppShell>;
  if (error && !signedOut) {
    return (
      <main className="mx-auto grid min-h-dvh max-w-md place-content-center gap-4 p-6 text-center">
        <p className="notice-error">{error.message}</p>
        <button type="button" className="btn-primary justify-self-center" onClick={() => mutate()}>Coba lagi</button>
      </main>
    );
  }
  return <div className="grid min-h-dvh place-content-center text-muted" role="status">Memuat…</div>;
}
