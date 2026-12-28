import type { PostSummary } from '@api';
import { Heart, ImageIcon, MessageCircle } from 'lucide-react';
import Link from 'next/link';
import { timeAgo } from '@/lib/format';
import { Avatar } from './avatar';

export function PostCard({ post }: { post: PostSummary }) {
  return (
    <Link href={`/forum/${post.id}`} className="panel grid gap-2 p-4 hover:border-teal sm:p-5">
      <span className="flex items-center gap-2 text-sm text-muted">
        <Avatar name={post.author.name} image={post.author.image} size={24} />
        <span className="font-semibold text-ink">{post.author.name}</span>
        {post.author.role === 'admin' && <span className="rounded bg-mint-soft px-1.5 text-xs font-semibold text-teal">Admin</span>}
        <span>{timeAgo(post.createdAt)}</span>
        {post.chapter && <span className="ml-auto rounded-full bg-paper px-2 py-0.5 text-xs">Bab {Number(post.chapter.slice(4))}</span>}
      </span>
      <span className="font-semibold">{post.title}</span>
      <span className="line-clamp-2 text-sm text-muted">{post.excerpt}</span>
      <span className="flex gap-4 text-sm text-muted">
        <span className="flex items-center gap-1"><Heart size={16} aria-hidden className={post.liked ? 'fill-teal text-teal' : undefined} />{post.likeCount}<span className="sr-only">suka</span></span>
        <span className="flex items-center gap-1"><MessageCircle size={16} aria-hidden />{post.commentCount}<span className="sr-only">komentar</span></span>
        {post.images.length > 0 && <span className="flex items-center gap-1"><ImageIcon size={16} aria-hidden />{post.images.length}<span className="sr-only">gambar</span></span>}
      </span>
    </Link>
  );
}
