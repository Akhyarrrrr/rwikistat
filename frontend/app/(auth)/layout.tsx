import Link from 'next/link';
import { Suspense } from 'react';

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <main className="grid min-h-dvh place-items-center bg-[linear-gradient(to_right,var(--color-line)_1px,transparent_1px),linear-gradient(to_bottom,var(--color-line)_1px,transparent_1px)] bg-[size:32px_32px] p-4">
      <div className="panel w-full max-w-sm p-6 shadow-sm sm:p-8">
        <Link href="/" className="mb-6 block">
          <img src="/logo-horizontal.png" alt="RWikiStat" className="h-9 w-auto" />
        </Link>
        <Suspense>{children}</Suspense>
      </div>
    </main>
  );
}
