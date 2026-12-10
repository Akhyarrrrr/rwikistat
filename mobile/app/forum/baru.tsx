import type { PostDetail } from '@api';
import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { ImagePlus, X } from 'lucide-react-native';
import { useState } from 'react';
import { Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { ChapterPicker } from '@/components/chapter-picker';
import { Button, Field, Input, Notice, Text } from '@/components/ui';
import { api, errorText } from '@/lib/api';
import colors from '@/lib/colors.json';

const MAX_IMAGES = 3;
const MAX_BYTES = 5 * 1024 * 1024;

export default function NewPostScreen() {
  const params = useLocalSearchParams<{ bab?: string }>();
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [chapter, setChapter] = useState(params.bab ?? '');
  const [images, setImages] = useState<ImagePicker.ImagePickerAsset[]>([]);
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);

  async function pickImages() {
    const picked = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: MAX_IMAGES - images.length,
      // Re-encodes as JPEG, which the server accepts, and keeps phone photos under the size limit.
      quality: 0.7,
    });
    if (picked.canceled) return;
    const fitting = picked.assets.filter((asset) => !asset.fileSize || asset.fileSize <= MAX_BYTES);
    setError(fitting.length < picked.assets.length ? 'Ukuran tiap gambar maksimal 5 MB.' : '');
    setImages((current) => [...current, ...fitting].slice(0, MAX_IMAGES));
  }

  async function submit() {
    setBusy(true);
    setError('');
    const form = new FormData();
    form.append('title', title.trim());
    form.append('body', body.trim());
    form.append('chapter', chapter);
    for (const image of images) form.append('images', new File(image.uri));
    try {
      const post = await api<PostDetail>('/posts', { form });
      router.replace({ pathname: '/forum/[id]', params: { id: post.id } });
    } catch (failure) {
      setError(errorText(failure));
      setBusy(false);
    }
  }

  return (
    <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined} className="flex-1">
      <ScrollView contentContainerClassName="gap-5 p-4 pb-12" keyboardShouldPersistTaps="handled">
        <Field label="Judul">
          <Input value={title} onChangeText={setTitle} maxLength={150} placeholder="Contoh: Kenapa hasil t.test saya beda dengan buku?" />
        </Field>
        <Field label="Isi">
          <Input value={body} onChangeText={setBody} multiline maxLength={5000} textAlignVertical="top" className="min-h-40"
            placeholder="Jelaskan pertanyaan atau idemu. Sertakan kode R kalau ada." />
        </Field>
        <Field label="Bab terkait">
          <ChapterPicker value={chapter} onChange={setChapter} emptyLabel="Tidak terkait bab" />
        </Field>
        <Field label={`Gambar (opsional, maks. ${MAX_IMAGES})`}>
          <View className="flex-row flex-wrap gap-3">
            {images.map((image, index) => (
              <View key={image.uri}>
                <Image source={{ uri: image.uri }} className="size-24 rounded-lg border border-line" accessibilityLabel={`Gambar ${index + 1}`} />
                <Pressable onPress={() => setImages((current) => current.filter((_, i) => i !== index))} accessibilityLabel={`Hapus gambar ${index + 1}`}
                  className="absolute -right-2 -top-2 rounded-full bg-ink p-1">
                  <X size={14} color={colors.white} />
                </Pressable>
              </View>
            ))}
            {images.length < MAX_IMAGES && (
              <Pressable onPress={pickImages} accessibilityRole="button"
                className="size-24 items-center justify-center gap-1 rounded-lg border border-dashed border-line active:border-teal">
                <ImagePlus size={22} color={colors.muted} />
                <Text className="text-xs text-muted">Tambah</Text>
              </Pressable>
            )}
          </View>
        </Field>
        {error !== '' && <Notice tone="error">{error}</Notice>}
        <View className="flex-row justify-end gap-3">
          <Button label="Batal" variant="ghost" onPress={() => router.back()} />
          <Button label={busy ? 'Menerbitkan…' : 'Terbitkan'} onPress={submit} busy={busy} disabled={title.trim().length < 3 || !body.trim()} />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}
