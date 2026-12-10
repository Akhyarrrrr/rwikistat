'use client';

import type { ChapterSummary } from '@api';
import { useApi } from '@/lib/api';

type Props = { name?: string; value?: string; defaultValue?: string; onChange?: (slug: string) => void; emptyLabel: string };

export function ChapterSelect({ name, value, defaultValue, onChange, emptyLabel }: Props) {
  const { data: chapters } = useApi<ChapterSummary[]>('/chapters');
  return (
    // Remount once the chapters arrive, so `defaultValue` can select one of them.
    <select key={chapters ? 'ready' : 'loading'} name={name} value={value} defaultValue={defaultValue} onChange={(event) => onChange?.(event.target.value)} className="input">
      <option value="">{emptyLabel}</option>
      {chapters?.map((chapter) => <option key={chapter.slug} value={chapter.slug}>Bab {chapter.number}: {chapter.title}</option>)}
    </select>
  );
}
