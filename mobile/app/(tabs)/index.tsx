import type { ChapterSummary, ChatQuota, Page, PostSummary, Progress } from '@api';
import { LinearGradient } from 'expo-linear-gradient';
import { Link } from 'expo-router';
import { ArrowRight, Sparkles } from 'lucide-react-native';
import { Pressable, ScrollView, View } from 'react-native';
import { PostCard } from '@/components/post-card';
import { MONO, Panel, Text } from '@/components/ui';
import { useApi, useMe, useRefreshOnFocus } from '@/lib/api';
import colors from '@/lib/colors.json';
import { chapterHref, resumeTarget } from '@/lib/progress';

export default function HomeScreen() {
  const { data: me } = useMe();
  const { data: chapters } = useApi<ChapterSummary[]>('/chapters');
  const { data: progress, mutate: refreshProgress } = useApi<Progress[]>('/progress');
  const { data: posts, mutate: refreshPosts } = useApi<Page<PostSummary>>('/posts');
  const { data: quota, mutate: refreshQuota } = useApi<ChatQuota>('/chat/quota');
  useRefreshOnFocus(refreshProgress);
  useRefreshOnFocus(refreshPosts);
  useRefreshOnFocus(refreshQuota);

  const resume = chapters && progress ? resumeTarget(chapters, progress) : undefined;
  const finished = progress?.filter((item) => item.completedAt).length ?? 0;

  return (
    <ScrollView contentContainerClassName="gap-6 p-4 pb-10">
      <Text className="font-poppins-semibold text-2xl">Halo, {me?.name.split(' ')[0]}.</Text>

      {resume !== undefined && (
        <Panel className="overflow-hidden">
          {resume ? (
            <Link href={chapterHref(resume.chapter.slug, resume.section)} asChild>
              <Pressable className="active:opacity-90">
                <LinearGradient colors={[colors.teal, colors.mint]} start={{ x: 0, y: 0 }} end={{ x: 1, y: 1 }}
                  style={{ flexDirection: 'row', alignItems: 'center', gap: 16, padding: 20 }}>
                  <Text className="text-5xl text-white/40" style={{ fontFamily: MONO, fontWeight: 'bold' }}>{resume.chapter.number}</Text>
                  <View className="flex-1 gap-1">
                    <Text className="text-sm text-white/80">{resume.started ? 'Lanjutkan belajar' : 'Mulai bab berikutnya'}</Text>
                    <Text className="font-poppins-semibold text-lg text-white">{resume.chapter.title}</Text>
                  </View>
                  <ArrowRight color={colors.white} />
                </LinearGradient>
              </Pressable>
            </Link>
          ) : (
            <Text className="p-5">Semua bab sudah selesai. Coba ulangi kuisnya atau jelajahi Playground.</Text>
          )}
          <View className="flex-row items-center gap-4 px-5 py-4">
            <View className="h-2 flex-1 overflow-hidden rounded-full bg-paper" accessibilityRole="progressbar"
              accessibilityValue={{ min: 0, max: 10, now: finished }} accessibilityLabel="Bab selesai">
              <View className="h-full rounded-full bg-mint" style={{ width: `${finished * 10}%` }} />
            </View>
            <Link href="/materi"><Text className="font-poppins-semibold text-sm text-teal">{finished} dari 10 bab selesai</Text></Link>
          </View>
        </Panel>
      )}

      <View className="flex-row gap-3">
        <Link href="/tutor" asChild>
          <Pressable className="flex-1 gap-2 rounded-2xl border border-line bg-white p-4 active:border-teal">
            <Sparkles color={colors.teal} />
            <Text className="font-poppins-semibold">Tutor AI</Text>
            <Text className="text-xs text-muted">{quota ? `Sisa ${quota.remaining} dari ${quota.limit} pertanyaan hari ini.` : 'Tanya apa saja soal statistika dan R.'}</Text>
          </Pressable>
        </Link>
        <Link href="/playground" asChild>
          <Pressable className="flex-1 gap-2 rounded-2xl bg-console p-4 active:opacity-90">
            <Text className="text-mint" style={{ fontFamily: MONO }}>&gt;_ Playground R</Text>
            <Text className="text-xs text-console-text">Tulis dan jalankan kode R bebas, langsung di HP.</Text>
          </Pressable>
        </Link>
      </View>

      <View className="gap-3">
        <View className="flex-row items-baseline justify-between">
          <Text className="font-poppins-semibold text-lg">Diskusi terbaru</Text>
          <Link href="/forum"><Text className="font-poppins-semibold text-sm text-teal">Lihat forum</Text></Link>
        </View>
        {posts?.items.length === 0 && <Panel className="p-5"><Text className="text-muted">Belum ada diskusi. Jadilah yang pertama bertanya di forum.</Text></Panel>}
        {posts?.items.slice(0, 4).map((post) => <PostCard key={post.id} post={post} />)}
      </View>
    </ScrollView>
  );
}
