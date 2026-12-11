import type { ChapterSummary } from '@api';
import { Pressable, ScrollView } from 'react-native';
import { useApi } from '@/lib/api';
import { Text } from './ui';

type Props = { value: string; onChange: (slug: string) => void; emptyLabel: string };

/** A row of chapter chips; '' stands for no chapter. */
export function ChapterPicker({ value, onChange, emptyLabel }: Props) {
  const { data: chapters } = useApi<ChapterSummary[]>('/chapters');
  const options = [{ slug: '', label: emptyLabel }, ...(chapters ?? []).map((chapter) => ({ slug: chapter.slug, label: `Bab ${chapter.number}` }))];
  return (
    <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerClassName="gap-2" accessibilityRole="radiogroup">
      {options.map((option) => {
        const active = option.slug === value;
        return (
          <Pressable key={option.slug} onPress={() => onChange(option.slug)} accessibilityRole="radio" accessibilityState={{ checked: active }}
            className={`rounded-full border px-3 py-1.5 ${active ? 'border-teal bg-mint-soft' : 'border-line bg-white'}`}>
            <Text className={`font-poppins-semibold text-sm ${active ? 'text-teal' : 'text-muted'}`}>{option.label}</Text>
          </Pressable>
        );
      })}
    </ScrollView>
  );
}
