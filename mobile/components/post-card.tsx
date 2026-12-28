import type { Author, PostSummary } from '@api';
import { Link } from 'expo-router';
import { Heart, Image as ImageIcon, MessageCircle } from 'lucide-react-native';
import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import colors from '@/lib/colors.json';
import { timeAgo } from '@/lib/format';
import { Avatar } from './avatar';
import { Text } from './ui';

export function AdminBadge({ author }: { author: Author }) {
  if (author.role !== 'admin') return null;
  return (
    <View className="rounded bg-mint-soft px-1.5">
      <Text className="font-poppins-semibold text-xs text-teal">Admin</Text>
    </View>
  );
}

export function PostCard({ post }: { post: PostSummary }) {
  return (
    <Link href={{ pathname: '/forum/[id]', params: { id: post.id } }} asChild>
      <Pressable className="gap-2 rounded-2xl border border-line bg-white p-4 active:border-teal">
        <View className="flex-row items-center gap-2">
          <Avatar name={post.author.name} image={post.author.image} size={24} />
          <Text className="shrink font-poppins-semibold text-sm" numberOfLines={1}>{post.author.name}</Text>
          <AdminBadge author={post.author} />
          <Text className="text-sm text-muted">{timeAgo(post.createdAt)}</Text>
          {post.chapter && <View className="ml-auto rounded-full bg-paper px-2 py-0.5"><Text className="text-xs">Bab {Number(post.chapter.slice(4))}</Text></View>}
        </View>
        <Text className="font-poppins-semibold">{post.title}</Text>
        <Text className="text-sm text-muted" numberOfLines={2}>{post.excerpt}</Text>
        <View className="flex-row gap-4">
          <Count icon={<Heart size={16} color={post.liked ? colors.teal : colors.muted} fill={post.liked ? colors.teal : 'none'} />} value={post.likeCount} label="suka" />
          <Count icon={<MessageCircle size={16} color={colors.muted} />} value={post.commentCount} label="komentar" />
          {post.images.length > 0 && <Count icon={<ImageIcon size={16} color={colors.muted} />} value={post.images.length} label="gambar" />}
        </View>
      </Pressable>
    </Link>
  );
}

function Count({ icon, value, label }: { icon: ReactNode; value: number; label: string }) {
  return (
    <View className="flex-row items-center gap-1" accessibilityLabel={`${value} ${label}`}>
      {icon}
      <Text className="text-sm text-muted">{value}</Text>
    </View>
  );
}
