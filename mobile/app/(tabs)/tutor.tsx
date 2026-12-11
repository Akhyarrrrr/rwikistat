import type { Chapter, ChatMessage, ChatQuota, ChatReply } from '@api';
import { router, useLocalSearchParams } from 'expo-router';
import { SendHorizontal, Sparkles, Trash2, X } from 'lucide-react-native';
import { useRef, useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, Pressable, ScrollView, TextInput, View, type ScrollViewInstance } from 'react-native';
import { Markdown } from '@/components/markdown';
import { Notice, Panel, Text } from '@/components/ui';
import { api, errorText, useApi } from '@/lib/api';
import colors from '@/lib/colors.json';

export default function TutorScreen() {
  const params = useLocalSearchParams<{ bab?: string; bagian?: string }>();
  const chapterSlug = params.bab || null;
  const { data: messages, mutate: setMessages } = useApi<ChatMessage[]>('/chat');
  const { data: quota, mutate: setQuota } = useApi<ChatQuota>('/chat/quota');
  const { data: chapter } = useApi<Chapter>(chapterSlug ? `/chapters/${chapterSlug}` : null);
  const section = chapter?.sections.find((item) => item.id === params.bagian);
  const [draft, setDraft] = useState('');
  const [pending, setPending] = useState('');
  const [error, setError] = useState('');
  const scroll = useRef<ScrollViewInstance>(null);
  const outOfQuota = quota?.remaining === 0;

  async function send() {
    const message = draft.trim();
    if (!message || pending) return;
    setPending(message);
    setDraft('');
    setError('');
    try {
      const reply = await api<ChatReply>('/chat', { json: { message, chapter: chapterSlug ?? undefined, section: section?.id } });
      await setMessages((current) => [...(current ?? []), reply.question, reply.reply], { revalidate: false });
      await setQuota(reply.quota, { revalidate: false });
    } catch (failure) {
      setError(errorText(failure));
      setDraft(message);
    } finally {
      setPending('');
    }
  }

  function clear() {
    Alert.alert('Hapus percakapan?', 'Semua percakapan dengan tutor dihapus. Kuota hari ini tidak dikembalikan.', [
      { text: 'Batal', style: 'cancel' },
      { text: 'Hapus', style: 'destructive', onPress: async () => {
        await api('/chat', { method: 'DELETE' }).catch((failure) => setError(errorText(failure)));
        await setMessages([], { revalidate: false });
      } },
    ]);
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={100} className="flex-1">
      <ScrollView ref={scroll} contentContainerClassName="gap-4 p-4" onContentSizeChange={() => scroll.current?.scrollToEnd()}>
        <View className="flex-row items-center gap-3">
          {quota && (
            <View className="rounded-full bg-mint-soft px-3 py-1">
              <Text className="font-poppins-semibold text-sm text-teal">Sisa {quota.remaining}/{quota.limit} hari ini</Text>
            </View>
          )}
          {Boolean(messages?.length) && (
            <Pressable onPress={clear} className="ml-auto flex-row items-center gap-1.5 p-2" accessibilityRole="button">
              <Trash2 size={16} color={colors.muted} /><Text className="font-poppins-semibold text-sm text-muted">Hapus percakapan</Text>
            </Pressable>
          )}
        </View>
        <Text className="text-sm text-muted">Jawaban AI bisa keliru, jadi cocokkan dengan buku. Jangan kirim data pribadi seperti NIK atau nomor HP.</Text>

        {messages?.length === 0 && !pending && (
          <Panel className="items-center gap-2 p-8">
            <Sparkles size={32} color={colors.teal} />
            <Text className="text-center font-poppins-semibold">Tanyakan apa saja tentang statistika dan R</Text>
            <Text className="text-center text-sm text-muted">Contoh: “Kapan saya pakai uji t, bukan uji z?”</Text>
          </Panel>
        )}
        {messages?.map((message) => <Bubble key={message.id} role={message.role} text={message.content} />)}
        {pending !== '' && <Bubble role="user" text={pending} />}
        {pending !== '' && <Text className="text-sm text-muted" accessibilityLiveRegion="polite">Tutor sedang menulis jawaban…</Text>}
      </ScrollView>

      <View className="gap-2 border-t border-line bg-white p-3">
        {chapter && (
          <View className="flex-row items-center gap-2 self-start rounded-full bg-mint-soft px-3 py-1">
            <Text className="font-poppins-semibold text-xs text-teal">Konteks: Bab {chapter.number}{section ? `, ${section.title}` : ''}</Text>
            <Pressable onPress={() => router.setParams({ bab: '', bagian: '' })} accessibilityLabel="Hapus konteks bab"><X size={14} color={colors.teal} /></Pressable>
          </View>
        )}
        {error !== '' && <Notice tone="error">{error}</Notice>}
        {outOfQuota && <Text className="text-sm text-muted">Kuota hari ini habis. Tutor bisa ditanya lagi besok.</Text>}
        <View className="flex-row items-end gap-2">
          <TextInput value={draft} onChangeText={setDraft} multiline maxLength={4000} editable={!outOfQuota} placeholder="Tulis pertanyaanmu…"
            placeholderTextColor={colors.muted} accessibilityLabel="Pertanyaan" className="max-h-32 flex-1 px-2 py-2 font-poppins text-base text-ink" />
          <Pressable onPress={send} disabled={!draft.trim() || pending !== '' || outOfQuota} accessibilityLabel="Kirim" accessibilityRole="button"
            className={`rounded-lg bg-teal p-3 ${!draft.trim() || pending || outOfQuota ? 'opacity-60' : ''}`}>
            <SendHorizontal size={18} color={colors.white} />
          </Pressable>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
}

function Bubble({ role, text }: { role: ChatMessage['role']; text: string }) {
  if (role === 'user') {
    return (
      <View className="max-w-[85%] self-end rounded-2xl rounded-br-sm bg-teal px-4 py-2.5">
        <Text selectable className="text-white">{text}</Text>
      </View>
    );
  }
  return <Panel className="rounded-bl-sm px-4 py-1"><Markdown text={text} blockLabel="Teks" /></Panel>;
}
