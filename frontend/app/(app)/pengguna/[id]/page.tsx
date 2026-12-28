'use client';

import type { PublicUser } from '@api';
import { useParams } from 'next/navigation';
import { Avatar } from '@/components/avatar';
import { PostList } from '@/components/post-list';
import { useApi } from '@/lib/api';

export default function UserPage() {
  const { id } = useParams<{ id: string }>();
  const { data: user, error } = useApi<PublicUser>(`/users/${id}`);

  if (error) return <p className="notice-error">{error.message}</p>;
  if (!user) return <p className="text-muted" role="status">Memuat…</p>;
  return (
    <div className="mx-auto grid max-w-3xl gap-6">
      <section className="panel flex items-center gap-4 p-5 sm:p-7">
        <Avatar name={user.name} image={user.image} size={72} />
        <div>
          <h1 className="text-xl font-semibold">{user.name}</h1>
          <p className="text-sm text-muted">{user.role === 'admin' ? 'Admin, ' : ''}{user.postCount} postingan</p>
        </div>
      </section>
      <PostList path={`/posts?author=${user.id}`} empty="Belum ada postingan." />
    </div>
  );
}
