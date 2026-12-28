'use client';

import type { Me } from '@api';
import { BookOpen, House, MessagesSquare, ShieldCheck, Sparkles, SquareTerminal } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { Avatar } from './avatar';

const NAV = [
  { href: '/beranda', label: 'Beranda', icon: House },
  { href: '/materi', label: 'Materi', icon: BookOpen },
  { href: '/playground', label: 'Playground', icon: SquareTerminal },
  { href: '/tutor', label: 'Tutor AI', icon: Sparkles },
  { href: '/forum', label: 'Forum', icon: MessagesSquare },
];

export function AppShell({ me, children }: { me: Me; children: React.ReactNode }) {
  const pathname = usePathname();
  const active = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const nav = me.role === 'admin' ? [...NAV, { href: '/admin', label: 'Admin', icon: ShieldCheck }] : NAV;

  return (
    <div className="pb-20 md:pb-0">
      <header className="sticky top-0 z-20 border-b border-line bg-white/90 backdrop-blur">
        <div className="mx-auto flex h-16 max-w-6xl items-center gap-6 px-4">
          <Link href="/beranda" className="shrink-0">
            <img src="/logo-horizontal.png" alt="RWikiStat" className="h-8 w-auto" />
          </Link>
          <nav aria-label="Menu utama" className="hidden gap-1 md:flex">
            {nav.map(({ href, label }) => (
              <Link key={href} href={href} aria-current={active(href) ? 'page' : undefined}
                className="rounded-lg px-3 py-2 text-sm font-semibold text-muted hover:text-teal aria-[current=page]:bg-mint-soft aria-[current=page]:text-teal">
                {label}
              </Link>
            ))}
          </nav>
          <Link href="/profil" className="ml-auto flex items-center gap-2 rounded-full py-1 pr-1 pl-3 text-sm font-semibold hover:bg-mint-soft" aria-current={active('/profil') ? 'page' : undefined}>
            <span className="hidden max-w-40 truncate sm:inline">{me.name}</span>
            <Avatar name={me.name} image={me.image} size={34} />
          </Link>
        </div>
      </header>

      <main className="mx-auto max-w-6xl px-4 py-6 md:py-10">{children}</main>

      <nav aria-label="Menu utama" className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-white md:hidden">
        {NAV.map(({ href, label, icon: Icon }) => (
          <Link key={href} href={href} aria-current={active(href) ? 'page' : undefined}
            className="flex flex-col items-center gap-1 py-2.5 text-[11px] font-semibold text-muted aria-[current=page]:text-teal">
            <Icon size={22} aria-hidden />
            {label}
          </Link>
        ))}
      </nav>
    </div>
  );
}
