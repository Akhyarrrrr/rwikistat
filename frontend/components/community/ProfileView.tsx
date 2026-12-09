"use client";
import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import Image from '@/components/SafeImage';
import { UserAuth } from '@/app/context/authContext';
import { communityApi, errorMessage } from './api';
import ForumFeed from '@/components/forum/ForumFeed';
import type { PublicUser } from '@/components/forum/types';

interface PrivateUser extends PublicUser { email?: string; nim?: string }
export default function ProfileView({ uid }: { uid: string }) {
  const { user } = UserAuth();
  const own = user?.uid === uid;
  const [profile, setProfile] = useState<PrivateUser | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const load = useCallback(async () => {
    setLoading(true); setError('');
    try { setProfile(await communityApi<PrivateUser>(own ? `/api/user/${encodeURIComponent(uid)}` : `/api/forum/user/${encodeURIComponent(uid)}`)); }
    catch (failure) { setError(errorMessage(failure)); }
    finally { setLoading(false); }
  }, [own, uid]);
  useEffect(() => { void load(); }, [load]);
  return <div className="community-page community-narrow"><Link className="community-link" href="/forum">Kembali ke forum</Link>{loading ? <p role="status">Memuat profil…</p> : error ? <div className="community-alert" role="alert"><p>{error}</p><button className="community-button" onClick={() => void load()}>Coba lagi</button></div> : profile && <><header className="community-profile"><Image src={profile.photoURL || '/avatar-test.png'} width={88} height={88} alt="" /><div><h1>{profile.displayName}</h1><p>{profile.role === 'admin' ? 'Admin' : 'Anggota'}{profile.verified ? ' · Terverifikasi' : ''}</p>{own && <p className="community-muted">{profile.email}{profile.nim ? ` · NPM ${profile.nim}` : ''}</p>}</div></header>{own && <><nav className="community-actions" aria-label="Ruang pribadi"><Link className="community-button" href="/riwayat">Grafik tersimpan</Link><Link className="community-button" href="/chatbot">Riwayat tutor AI</Link></nav></>}<section className="community-stack"><h2>{own ? 'Diskusi dan simpanan saya' : 'Diskusi publik'}</h2><ForumFeed key={uid} ownerUid={uid} allowFilters={own} /></section></>}</div>;
}
