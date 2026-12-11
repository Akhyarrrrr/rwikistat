import type { Progress } from '@api';
import { View } from 'react-native';
import { Text } from './ui';

function status(progress: Progress | undefined) {
  if (progress?.completedAt) return { label: 'Selesai', box: 'bg-mint-soft', text: 'text-teal-dark' };
  if (progress) return { label: 'Sedang dibaca', box: 'bg-amber/20', text: 'text-ink' };
  return { label: 'Belum mulai', box: 'bg-paper', text: 'text-muted' };
}

export function ChapterStatus({ progress }: { progress: Progress | undefined }) {
  const { label, box, text } = status(progress);
  return (
    <View className={`rounded-full px-2.5 py-0.5 ${box}`}>
      <Text className={`font-poppins-semibold text-xs ${text}`}>{label}</Text>
    </View>
  );
}
