import { router } from 'expo-router';
import { PenLine, Search } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { ChapterPicker } from '@/components/chapter-picker';
import { PostFeed } from '@/components/post-feed';
import { Button, Input, Text } from '@/components/ui';
import colors from '@/lib/colors.json';

const SORTS = [['new', 'Terbaru'], ['popular', 'Terpopuler']] as const;

export default function ForumScreen() {
  const [search, setSearch] = useState('');
  const [q, setQ] = useState('');
  const [chapter, setChapter] = useState('');
  const [sort, setSort] = useState<'new' | 'popular'>('new');

  const query = new URLSearchParams({ sort });
  if (q) query.set('q', q);
  if (chapter) query.set('chapter', chapter);

  const header = (
    <View className="mb-1 gap-3">
      <Button label="Tulis postingan" icon={PenLine} className="self-start"
        onPress={() => router.push({ pathname: '/forum/baru', params: chapter ? { bab: chapter } : {} })} />
      <View className="justify-center">
        <View className="absolute left-3 z-10"><Search size={18} color={colors.muted} /></View>
        <Input value={search} onChangeText={setSearch} onSubmitEditing={() => setQ(search.trim())} returnKeyType="search"
          placeholder="Cari judul atau isi…" accessibilityLabel="Cari postingan" className="pl-10" />
      </View>
      <ChapterPicker value={chapter} onChange={setChapter} emptyLabel="Semua bab" />
      <View className="flex-row self-start rounded-lg border border-line bg-white p-1" accessibilityRole="radiogroup">
        {SORTS.map(([value, label]) => (
          <Pressable key={value} onPress={() => setSort(value)} accessibilityRole="radio" accessibilityState={{ checked: sort === value }}
            className={`rounded-md px-3 py-1.5 ${sort === value ? 'bg-mint-soft' : ''}`}>
            <Text className={`font-poppins-semibold text-sm ${sort === value ? 'text-teal' : 'text-muted'}`}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );

  return <PostFeed path={`/posts?${query}`} header={header}
    empty={q || chapter ? 'Tidak ada postingan yang cocok.' : 'Belum ada postingan. Mulai diskusi pertama!'} />;
}
