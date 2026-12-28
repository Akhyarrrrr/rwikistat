import type { Comment, PostDetail } from '@api';
import * as WebBrowser from 'expo-web-browser';
import { Link, router, useLocalSearchParams } from 'expo-router';
import { Bookmark, Heart, Trash2 } from 'lucide-react-native';
import { useState } from 'react';
import { Alert, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { Avatar } from '@/components/avatar';
import { AdminBadge } from '@/components/post-card';
import { Button, Input, Loading, Notice, Panel, Text } from '@/components/ui';
import { api, errorText, useApi, useMe } from '@/lib/api';
import colors from '@/lib/colors.json';
import { mediaUrl } from '@/lib/config';
import { timeAgo } from '@/lib/format';

function confirm(title: string, message: string, action: string, onConfirm: () => void) {
  Alert.alert(title, message, [{ text: 'Batal', style: 'cancel' }, { text: action, style: 'destructive', onPress: onConfirm }]);
}

export default function PostScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data: me } = useMe();
  const { data: post, error, mutate } = useApi<PostDetail>(`/posts/${id}`);
  const { data: comments, mutate: setComments } = useApi<Comment[]>(`/posts/${id}/comments`);
  const [draft, setDraft] = useState('');
  const [failure, setFailure] = useState('');
  const [sending, setSending] = useState(false);

  const canDelete = (authorId: string) => me?.id === authorId || me?.role === 'admin';

  async function toggle(kind: 'like' | 'bookmark', on: boolean) {
    setFailure('');
    try {
      await mutate(await api<PostDetail>(`/posts/${id}/${kind}`, { method: on ? 'DELETE' : 'PUT' }), { revalidate: false });
    } catch (problem) {
      setFailure(errorText(problem));
    }
  }

  function removePost() {
    confirm('Hapus postingan?', 'Postingan beserta komentarnya dihapus dan tidak bisa dikembalikan.', 'Hapus', async () => {
      try {
        await api(`/posts/${id}`, { method: 'DELETE' });
        router.back();
      } catch (problem) {
        setFailure(errorText(problem));
      }
    });
  }

  async function addComment() {
    setSending(true);
    setFailure('');
    try {
      const comment = await api<Comment>(`/posts/${id}/comments`, { json: { body: draft.trim() } });
      await setComments((current) => [...(current ?? []), comment], { revalidate: false });
      setDraft('');
      mutate();
    } catch (problem) {
      setFailure(errorText(problem));
    } finally {
      setSending(false);
    }
  }

  function removeComment(commentId: number) {
    confirm('Hapus komentar?', 'Komentar ini dihapus dan tidak bisa dikembalikan.', 'Hapus', async () => {
      try {
        await api(`/comments/${commentId}`, { method: 'DELETE' });
        await setComments((current) => current?.filter((comment) => comment.id !== commentId), { revalidate: false });
        mutate();
      } catch (problem) {
        setFailure(errorText(problem));
      }
    });
  }

  if (error) return <View className="p-4"><Notice tone="error">{error.message}</Notice></View>;
  if (!post) return <Loading label="Memuat postingan…" />;

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={100} className="flex-1">
      <ScrollView contentContainerClassName="gap-5 p-4 pb-12" keyboardShouldPersistTaps="handled">
        <Panel className="gap-4 p-5">
          <View className="flex-row items-center gap-3">
            <Avatar name={post.author.name} image={post.author.image} size={40} />
            <View className="flex-1">
              <View className="flex-row items-center gap-2">
                <Link href={{ pathname: '/pengguna/[id]', params: { id: post.author.id } }}><Text className="font-poppins-semibold">{post.author.name}</Text></Link>
                <AdminBadge author={post.author} />
              </View>
              <Text className="text-sm text-muted">{timeAgo(post.createdAt)}</Text>
            </View>
            {post.chapter && (
              <Link href={{ pathname: '/materi/[slug]', params: { slug: post.chapter } }} asChild>
                <Pressable className="rounded-full bg-paper px-3 py-1"><Text className="font-poppins-semibold text-xs">Bab {Number(post.chapter.slice(4))}</Text></Pressable>
              </Link>
            )}
          </View>
          <Text className="font-poppins-semibold text-xl">{post.title}</Text>
          <Text selectable>{post.body}</Text>
          {post.images.map((src) => (
            <Pressable key={src} onPress={() => WebBrowser.openBrowserAsync(mediaUrl(src))} accessibilityLabel="Buka gambar lampiran">
              <Image source={{ uri: mediaUrl(src) }} className="h-64 w-full rounded-lg border border-line bg-paper" resizeMode="contain" />
            </Pressable>
          ))}
          <View className="flex-row flex-wrap items-center gap-1 border-t border-line pt-3">
            <Pressable onPress={() => toggle('like', post.liked)} accessibilityRole="button" accessibilityState={{ selected: post.liked }}
              className="flex-row items-center gap-2 rounded-lg px-3 py-2 active:bg-mint-soft">
              <Heart size={18} color={post.liked ? colors.teal : colors.muted} fill={post.liked ? colors.teal : 'none'} />
              <Text className={`font-poppins-semibold text-sm ${post.liked ? 'text-teal' : 'text-muted'}`}>{post.likeCount} suka</Text>
            </Pressable>
            <Pressable onPress={() => toggle('bookmark', post.bookmarked)} accessibilityRole="button" accessibilityState={{ selected: post.bookmarked }}
              className="flex-row items-center gap-2 rounded-lg px-3 py-2 active:bg-mint-soft">
              <Bookmark size={18} color={post.bookmarked ? colors.teal : colors.muted} fill={post.bookmarked ? colors.teal : 'none'} />
              <Text className={`font-poppins-semibold text-sm ${post.bookmarked ? 'text-teal' : 'text-muted'}`}>{post.bookmarked ? 'Tersimpan' : 'Simpan'}</Text>
            </Pressable>
            {canDelete(post.author.id) && (
              <Pressable onPress={removePost} accessibilityRole="button" className="ml-auto flex-row items-center gap-2 rounded-lg px-3 py-2 active:bg-danger/10">
                <Trash2 size={18} color={colors.danger} /><Text className="font-poppins-semibold text-sm text-danger">Hapus</Text>
              </Pressable>
            )}
          </View>
        </Panel>

        {failure !== '' && <Notice tone="error">{failure}</Notice>}

        <Text className="font-poppins-semibold text-lg">{post.commentCount} komentar</Text>
        {comments?.map((comment) => (
          <View key={comment.id} className="flex-row gap-3">
            <Avatar name={comment.author.name} image={comment.author.image} size={32} />
            <Panel className="flex-1 gap-1 px-4 py-3">
              <View className="flex-row items-center gap-2">
                <Link href={{ pathname: '/pengguna/[id]', params: { id: comment.author.id } }} className="shrink">
                  <Text className="font-poppins-semibold text-sm">{comment.author.name}</Text>
                </Link>
                <Text className="text-sm text-muted">{timeAgo(comment.createdAt)}</Text>
                {canDelete(comment.author.id) && (
                  <Pressable onPress={() => removeComment(comment.id)} accessibilityLabel="Hapus komentar" className="ml-auto p-1">
                    <Trash2 size={16} color={colors.muted} />
                  </Pressable>
                )}
              </View>
              <Text selectable>{comment.body}</Text>
            </Panel>
          </View>
        ))}

        <Input value={draft} onChangeText={setDraft} multiline maxLength={2000} textAlignVertical="top" className="min-h-24"
          placeholder="Tulis komentar…" accessibilityLabel="Komentar" />
        <Button label={sending ? 'Mengirim…' : 'Kirim komentar'} onPress={addComment} busy={sending} disabled={!draft.trim()} className="self-end" />
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
