"use client";

import '../learning.css';
import '../community.css';
import '../workspace.css';
import Image from 'next/image';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState, type ReactNode } from 'react';
import { MdAccountCircle, MdForum, MdHistory, MdLibraryBooks, MdLogout, MdMenu, MdSms, MdSupervisorAccount, MdTerminal } from 'react-icons/md';
import { UserAuth } from '@/app/context/authContext';

const links = [
  ['/compiler', 'R Compiler', MdTerminal],
  ['/modul', 'Modul', MdLibraryBooks],
  ['/forum', 'Forum', MdForum],
  ['/chatbot', 'Chat Bot', MdSms],
  ['/riwayat', 'Riwayat Gambar', MdHistory],
  ['/profile', 'Profile', MdAccountCircle],
] as const;

export default function DefaultLayout({ children }: { children: ReactNode }) {
  const { user, profile, loading, error, isAdmin, logOut } = UserAuth();
  const path = usePathname();
  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutError, setLogoutError] = useState('');
  const adminOnly = path.startsWith('/verified') || path === '/modul/addNew';
  const navItems = isAdmin ? [...links, ['/verified', 'Manage User', MdSupervisorAccount] as const] : links;

  return (
    <div className="workspace">
      <header className="workspace-mobile-header">
        <button type="button" aria-label="Menu" aria-controls="workspace-sidebar" aria-expanded={menuOpen} onClick={() => setMenuOpen(!menuOpen)}><MdMenu size={24}/></button>
      </header>
      {menuOpen && <button type="button" className="workspace-backdrop" aria-label="Tutup menu" onClick={() => setMenuOpen(false)}/>}
      <aside id="workspace-sidebar" className="workspace-sidebar" data-open={menuOpen}>
        <Link href="/" className="workspace-logo"><Image src="/logo-horizontal.png" alt="RWikiStat" width={128} height={40}/></Link>
        <nav aria-label="Menu RWikiStat">
          {navItems.map(([href, label, Icon]) => (
            <Link key={href} href={href} onClick={() => setMenuOpen(false)} aria-current={path === href || path.startsWith(href + '/') ? 'page' : undefined}>
              <Icon size={23} aria-hidden="true"/>{label}
            </Link>
          ))}
        </nav>
        {user && <div className="workspace-account">
          <div><strong>{profile?.displayName || user.displayName || 'Akun saya'}</strong><small>{user.email}</small></div>
          <button type="button" aria-label="Keluar" onClick={() => void logOut().catch(() => setLogoutError('Belum berhasil keluar. Coba lagi.'))}><MdLogout size={22}/></button>
        </div>}
        {logoutError && <p role="alert">{logoutError}</p>}
      </aside>
      <main className="workspace-main">
        {loading ? <p className="community-page" role="status">Memuat akun…</p>
          : !user ? <section className="community-page"><h1>Masuk ke RWikiStat</h1><Link className="community-button" href={'/signin?next=' + encodeURIComponent(path)}>Masuk</Link></section>
          : error ? <section className="community-page" role="alert"><p>{error}</p><button className="community-button" onClick={() => window.location.reload()}>Coba lagi</button></section>
          : adminOnly && !isAdmin ? <section className="community-page"><h1>Akses admin diperlukan</h1><Link href="/modul">Kembali ke modul</Link></section>
          : children}
      </main>
    </div>
  );
}
