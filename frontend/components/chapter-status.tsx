import type { Progress } from '@api';

export function chapterStatus(progress: Progress | undefined): { label: string; tone: string } {
  if (progress?.completedAt) return { label: 'Selesai', tone: 'bg-mint-soft text-teal-dark' };
  if (progress) return { label: 'Sedang dibaca', tone: 'bg-amber/20 text-ink' };
  return { label: 'Belum mulai', tone: 'bg-paper text-muted' };
}

export function ChapterStatus({ progress }: { progress: Progress | undefined }) {
  const { label, tone } = chapterStatus(progress);
  return <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${tone}`}>{label}</span>;
}
