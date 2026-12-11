import type { ChapterSummary, Progress } from '@api';
import { Link } from 'expo-router';
import { FlatList, Pressable, View } from 'react-native';
import { ChapterStatus } from '@/components/chapter-status';
import { Loading, MONO, Notice, Text } from '@/components/ui';
import { useApi, useRefreshOnFocus } from '@/lib/api';
import { chapterHref } from '@/lib/progress';

export default function ChaptersScreen() {
  const { data: chapters, error } = useApi<ChapterSummary[]>('/chapters');
  const { data: progress, mutate: refreshProgress } = useApi<Progress[]>('/progress');
  useRefreshOnFocus(refreshProgress);

  return (
    <FlatList data={chapters ?? []} keyExtractor={(chapter) => chapter.slug} contentContainerClassName="gap-3 p-4 pb-10"
      ListHeaderComponent={<Text className="text-muted">Sepuluh bab buku Prof. Hizir. Kerjakan berurutan, mulai dari Bab 1.</Text>}
      ListEmptyComponent={error ? <Notice tone="error">{error.message}</Notice> : <Loading />}
      renderItem={({ item: chapter }) => {
        const mine = progress?.find((item) => item.chapter === chapter.slug);
        return (
          <Link href={chapterHref(chapter.slug, mine?.lastSection)} asChild>
            <Pressable className="flex-row items-center gap-4 rounded-2xl border border-line bg-white p-4 active:border-teal">
              <Text className="w-9 text-center text-2xl text-teal" style={{ fontFamily: MONO, fontWeight: 'bold' }}>{chapter.number}</Text>
              <View className="flex-1 gap-1">
                <Text className="font-poppins-semibold">{chapter.title}</Text>
                <Text className="text-sm text-muted">
                  {chapter.sectionCount} bagian{chapter.hasLab ? ', lab interaktif' : ''}
                  {mine?.quizBest != null ? `, kuis terbaik ${mine.quizBest}/5` : ''}
                </Text>
                <View className="flex-row"><ChapterStatus progress={mine} /></View>
              </View>
            </Pressable>
          </Link>
        );
      }} />
  );
}
