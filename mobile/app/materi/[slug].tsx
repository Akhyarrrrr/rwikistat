import type { Chapter, Progress } from '@api';
import * as WebBrowser from 'expo-web-browser';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { ArrowLeft, ArrowRight, Check, FileText, List, MessagesSquare, Sparkles, X } from 'lucide-react-native';
import { useEffect, useState } from 'react';
import { Modal, Pressable, ScrollView, View } from 'react-native';
import { Markdown } from '@/components/markdown';
import { QuizView } from '@/components/quiz';
import { ShinyLab } from '@/components/shiny-lab';
import { Button, Loading, MONO, Notice, Text } from '@/components/ui';
import { api, useApi } from '@/lib/api';
import colors from '@/lib/colors.json';
import { mediaUrl } from '@/lib/config';

type Part = { id: string; title: string; markdown?: string };

function minutesToRead(markdown: string): number {
  return Math.max(1, Math.round(markdown.split(/\s+/).length / 180));
}

export default function ChapterScreen() {
  const { slug, bagian } = useLocalSearchParams<{ slug: string; bagian?: string }>();
  const { data: chapter, error } = useApi<Chapter>(`/chapters/${slug}`);
  const { data: progress, mutate: refreshProgress } = useApi<Progress[]>('/progress');
  const [tocOpen, setTocOpen] = useState(false);
  const mine = progress?.find((item) => item.chapter === slug);

  const parts: Part[] = chapter ? [
    ...chapter.sections,
    ...(chapter.lab ? [{ id: 'lab', title: 'Lab interaktif' }] : []),
    ...(chapter.quiz ? [{ id: 'kuis', title: 'Kuis' }] : []),
  ] : [];
  const index = Math.max(0, parts.findIndex((part) => part.id === bagian));
  const part = parts[index];
  const lastSectionIndex = (chapter?.sections.length ?? 0) - 1;

  // Remember the reading position; lab and quiz are not reading positions.
  useEffect(() => {
    if (part?.markdown === undefined) return;
    api(`/progress/${slug}`, { method: 'PUT', json: { lastSection: part.id } }).then(() => refreshProgress(), () => undefined);
  }, [slug, part?.id, part?.markdown, refreshProgress]);

  function go(target: number) {
    setTocOpen(false);
    router.setParams({ bagian: parts[target].id });
  }

  async function finish() {
    await api(`/progress/${slug}`, { method: 'PUT', json: { lastSection: part.id, completed: true } }).catch(() => undefined);
    await refreshProgress();
    if (index + 1 < parts.length) go(index + 1);
  }

  if (error) return <View className="p-4"><Notice tone="error">{error.message}</Notice></View>;
  if (!chapter || !part) return <Loading label="Memuat materi…" />;

  const read = (itemIndex: number) =>
    Boolean(mine?.completedAt) || itemIndex < chapter.sections.findIndex((section) => section.id === mine?.lastSection);

  return (
    <>
      <Stack.Screen options={{ title: `Bab ${chapter.number}` }} />
      <ScrollView key={part.id} contentContainerClassName="p-4 pb-12" keyboardShouldPersistTaps="handled">
        <Text className="font-poppins-semibold text-2xl">{chapter.title}</Text>
        <View className="mt-3 flex-row flex-wrap gap-2">
          <Button label="Tanya tutor" icon={Sparkles} variant="secondary"
            onPress={() => router.push({ pathname: '/tutor', params: { bab: slug, bagian: part.markdown !== undefined ? part.id : '' } })} />
          <Button label="Diskusikan" icon={MessagesSquare} variant="secondary" onPress={() => router.push({ pathname: '/forum/baru', params: { bab: slug } })} />
          <Button label="PDF asli" icon={FileText} variant="secondary" onPress={() => WebBrowser.openBrowserAsync(mediaUrl(chapter.pdfUrl))} />
        </View>

        <Pressable onPress={() => setTocOpen(true)} accessibilityRole="button"
          className="mt-5 flex-row items-center gap-3 rounded-xl border border-line bg-white px-4 py-3 active:border-teal">
          <List size={20} color={colors.teal} />
          <View className="flex-1">
            <Text className="text-xs text-muted">Daftar isi, bagian {index + 1} dari {parts.length}</Text>
            <Text className="font-poppins-semibold" numberOfLines={1}>{part.title}</Text>
          </View>
          {part.markdown !== undefined && <Text className="text-xs text-muted">{minutesToRead(part.markdown)} menit</Text>}
        </Pressable>

        <View className="mt-5">
          {part.markdown !== undefined && <Markdown text={part.markdown} />}
          {part.id === 'lab' && chapter.lab && <ShinyLab code={chapter.lab} chapterNumber={chapter.number} />}
          {part.id === 'kuis' && chapter.quiz && (
            <QuizView key={slug} slug={slug} quiz={chapter.quiz} best={mine?.quizBest ?? null} onScored={() => refreshProgress()} />
          )}
        </View>

        <View className="mt-8 flex-row gap-3 border-t border-line pt-5">
          {index > 0 && <Button label="Sebelumnya" icon={ArrowLeft} variant="secondary" onPress={() => go(index - 1)} />}
          {index === lastSectionIndex ? (
            <Button label="Selesai membaca" icon={Check} onPress={finish} className="ml-auto" />
          ) : index + 1 < parts.length && (
            <Button label="Berikutnya" icon={ArrowRight} onPress={() => go(index + 1)} className="ml-auto" />
          )}
        </View>
      </ScrollView>

      <Modal visible={tocOpen} transparent animationType="slide" onRequestClose={() => setTocOpen(false)}>
        <Pressable className="flex-1 bg-ink/40" onPress={() => setTocOpen(false)} accessibilityLabel="Tutup daftar isi" />
        <View className="max-h-[75%] rounded-t-3xl bg-white pb-8">
          <View className="flex-row items-center border-b border-line px-5 py-4">
            <Text className="flex-1 font-poppins-semibold text-lg">Daftar isi</Text>
            <Pressable onPress={() => setTocOpen(false)} accessibilityLabel="Tutup"><X color={colors.muted} /></Pressable>
          </View>
          <ScrollView contentContainerClassName="p-2">
            {parts.map((item, itemIndex) => {
              const current = item.id === part.id;
              return (
                <Pressable key={item.id} onPress={() => go(itemIndex)} accessibilityState={{ selected: current }}
                  className={`flex-row items-center gap-3 rounded-lg px-3 py-3 ${current ? 'bg-mint-soft' : 'active:bg-paper'}`}>
                  <Text className="w-6 text-xs text-muted" style={{ fontFamily: MONO }}>{itemIndex + 1}</Text>
                  <Text className={`flex-1 ${current ? 'font-poppins-semibold text-teal' : item.markdown === undefined ? 'text-teal' : ''}`}>{item.title}</Text>
                  {item.markdown !== undefined && read(itemIndex) && <Check size={16} color={colors.mint} accessibilityLabel="sudah dibaca" />}
                </Pressable>
              );
            })}
          </ScrollView>
        </View>
      </Modal>
    </>
  );
}
