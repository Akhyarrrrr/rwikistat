"use client";
import { useState } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { UserAuth } from '@/app/context/authContext';
import ForumFeed from '@/components/forum/ForumFeed';
import PostComposer from '@/components/forum/PostComposer';

export default function ForumPage() {
  const { user } = UserAuth();
  const router = useRouter();
  const [version, setVersion] = useState(0);
  return <div className="community-page community-narrow"><header className="community-heading"><div><h1>Forum</h1></div></header><nav className="community-actions" aria-label="Tautan forum"><Link className="community-link" href="/modul">Modul</Link><Link className="community-link" href="/profile">Diskusi dan simpanan saya</Link></nav>{user && <PostComposer uid={user.uid} onPosted={id => { setVersion(value => value + 1); router.push(`/forum/${encodeURIComponent(id)}`); }} />}<ForumFeed key={version} /></div>;
}
