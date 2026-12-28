'use client';

import type { PostDetail } from '@api';
import { ImagePlus, X } from 'lucide-react';
import { useRouter, useSearchParams } from 'next/navigation';
import { useState } from 'react';
import { useSWRConfig } from 'swr';
import { ChapterSelect } from '@/components/chapter-select';
import { api } from '@/lib/api';

const MAX_IMAGES = 3;
const MAX_BYTES = 5 * 1024 * 1024;

export default function NewPostPage() {
  const router = useRouter();
  const chapter = useSearchParams().get('bab') ?? '';
  const { mutate } = useSWRConfig();
  const [images, setImages] = useState<{ file: File; preview: string }[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  function addImages(files: FileList | null) {
    const picked = [...(files ?? [])];
    if (picked.some((file) => file.size > MAX_BYTES)) setError('Ukuran tiap gambar maksimal 5 MB.');
    else setError('');
    const room = MAX_IMAGES - images.length;
    const added = picked.filter((file) => file.size <= MAX_BYTES).slice(0, room).map((file) => ({ file, preview: URL.createObjectURL(file) }));
    setImages((current) => [...current, ...added]);
  }

  async function submit(form: FormData) {
    setBusy(true);
    setError('');
    form.delete('images');
    for (const image of images) form.append('images', image.file);
    try {
      const post = await api<PostDetail>('/posts', { form });
      await mutate((key) => typeof key === 'string' && key.startsWith('/posts'));
      router.push(`/forum/${post.id}`);
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : String(failure));
      setBusy(false);
    }
  }

  return (
    <div className="mx-auto max-w-2xl">
      <h1 className="text-2xl font-semibold md:text-3xl">Tulis postingan</h1>
      <form action={submit} className="panel mt-6 grid gap-5 p-5 sm:p-6">
        <label className="field">Judul<input name="title" className="input" minLength={3} maxLength={150} required placeholder="Contoh: Kenapa hasil t.test saya beda dengan buku?" /></label>
        <label className="field">Isi<textarea name="body" className="input min-h-40" maxLength={5000} required placeholder="Jelaskan pertanyaan atau idemu. Sertakan kode R kalau ada." /></label>
        <label className="field">Bab terkait<ChapterSelect name="chapter" defaultValue={chapter} emptyLabel="Tidak terkait bab tertentu" /></label>

        <div className="grid gap-2">
          <span className="text-sm font-semibold">Gambar (opsional, maks. {MAX_IMAGES}, PNG atau JPEG)</span>
          <div className="flex flex-wrap gap-3">
            {images.map((image, index) => (
              <div key={image.preview} className="relative">
                <img src={image.preview} alt={image.file.name} className="size-24 rounded-lg border border-line object-cover" />
                <button type="button" onClick={() => { URL.revokeObjectURL(image.preview); setImages((current) => current.filter((_, i) => i !== index)); }}
                  className="absolute -top-2 -right-2 rounded-full bg-ink p-1 text-white" aria-label={`Hapus ${image.file.name}`}>
                  <X size={14} aria-hidden />
                </button>
              </div>
            ))}
            {images.length < MAX_IMAGES && (
              <label className="grid size-24 cursor-pointer place-content-center justify-items-center gap-1 rounded-lg border border-dashed border-line text-xs text-muted hover:border-teal hover:text-teal">
                <ImagePlus size={22} aria-hidden />Tambah
                <input type="file" accept="image/png,image/jpeg" multiple className="sr-only" onChange={(event) => { addImages(event.target.files); event.target.value = ''; }} />
              </label>
            )}
          </div>
        </div>

        {error && <p className="notice-error" role="alert">{error}</p>}
        <div className="flex justify-end gap-3">
          <button type="button" onClick={() => router.back()} className="btn-ghost">Batal</button>
          <button className="btn-primary" disabled={busy}>{busy ? 'Menerbitkan…' : 'Terbitkan'}</button>
        </div>
      </form>
    </div>
  );
}
