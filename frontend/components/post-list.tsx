'use client';

import type { Page, PostSummary } from '@api';
import { useState } from 'react';
import { useApi } from '@/lib/api';
import { Pager } from './pager';
import { PostCard } from './post-card';

/** Paged posts from a list endpoint such as `/posts?author=<id>` or `/me/bookmarks`. */
export function PostList({ path, empty }: { path: string; empty: string }) {
  const [page, setPage] = useState(1);
  const { data, error } = useApi<Page<PostSummary>>(`${path}${path.includes('?') ? '&' : '?'}page=${page}`);
  if (error) return <p className="notice-error">{error.message}</p>;
  if (data?.items.length === 0) return <p className="panel p-6 text-center text-muted">{empty}</p>;
  return (
    <>
      <div className="grid gap-3">{data?.items.map((post) => <PostCard key={post.id} post={post} />)}</div>
      {data && <Pager page={data.page} totalPages={data.totalPages} onPage={setPage} />}
    </>
  );
}
