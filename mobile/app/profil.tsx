import type { Me } from '@api';
import { File } from 'expo-file-system';
import * as ImagePicker from 'expo-image-picker';
import { Camera, LogOut } from 'lucide-react-native';
import { useState } from 'react';
import { Pressable, View } from 'react-native';
import { mutate as mutateAll } from 'swr';
import { Avatar } from '@/components/avatar';
import { PostFeed } from '@/components/post-feed';
import { Button, Field, Input, Notice, Panel, Text } from '@/components/ui';
import { api, errorText, useMe } from '@/lib/api';
import { authClient } from '@/lib/auth-client';
import colors from '@/lib/colors.json';

const TABS = [['posts', 'Postingan saya'], ['saved', 'Disimpan']] as const;

export default function ProfileScreen() {
  const { data: me } = useMe();
  return me ? <Profile me={me} /> : null;
}

function Profile({ me }: { me: Me }) {
  const { mutate } = useMe();
  const [name, setName] = useState(me.name);
  const [nim, setNim] = useState(me.nim ?? '');
  const [institution, setInstitution] = useState(me.institution ?? '');
  const [tab, setTab] = useState<'posts' | 'saved'>('posts');
  const [message, setMessage] = useState<{ ok: boolean; text: string } | null>(null);
  const [busy, setBusy] = useState(false);

  async function save() {
    setBusy(true);
    setMessage(null);
    try {
      await mutate(await api<Me>('/me', { method: 'PATCH', json: { name: name.trim(), nim: nim.trim(), institution: institution.trim() } }), { revalidate: false });
      setMessage({ ok: true, text: 'Profil disimpan.' });
    } catch (error) {
      setMessage({ ok: false, text: errorText(error) });
    } finally {
      setBusy(false);
    }
  }

  async function changeAvatar() {
    const picked = await ImagePicker.launchImageLibraryAsync({ mediaTypes: ['images'], allowsEditing: true, aspect: [1, 1], quality: 0.7 });
    if (picked.canceled) return;
    const form = new FormData();
    form.append('avatar', new File(picked.assets[0].uri));
    try {
      await mutate(await api<Me>('/me/avatar', { form }), { revalidate: false });
      setMessage({ ok: true, text: 'Foto profil diganti.' });
    } catch (error) {
      setMessage({ ok: false, text: errorText(error) });
    }
  }

  async function signOut() {
    await authClient.signOut();
    // Drop every cached response so the next account starts clean.
    await mutateAll(() => true, undefined, { revalidate: false });
  }

  const header = (
    <View className="mb-1 gap-5">
      <Panel className="gap-4 p-5">
        <View className="flex-row items-center gap-4">
          <Pressable onPress={changeAvatar} accessibilityLabel="Ganti foto profil" accessibilityRole="button">
            <Avatar name={me.name} image={me.image} size={64} />
            <View className="absolute bottom-0 right-0 rounded-full bg-teal p-1.5"><Camera size={12} color={colors.white} /></View>
          </Pressable>
          <View className="flex-1">
            <Text className="font-poppins-semibold text-lg" numberOfLines={1}>{me.name}</Text>
            <Text className="text-sm text-muted" numberOfLines={1}>{me.email}{me.role === 'admin' ? ', admin' : ''}</Text>
          </View>
        </View>
        <Field label="Nama"><Input value={name} onChangeText={setName} maxLength={100} autoComplete="name" /></Field>
        <Field label="NIM (opsional)"><Input value={nim} onChangeText={setNim} keyboardType="number-pad" maxLength={20} /></Field>
        <Field label="Institusi (opsional)">
          <Input value={institution} onChangeText={setInstitution} maxLength={120} placeholder="Universitas Syiah Kuala" />
        </Field>
        {message && <Notice tone={message.ok ? 'ok' : 'error'}>{message.text}</Notice>}
        <View className="flex-row justify-between">
          <Button label="Keluar" icon={LogOut} variant="ghost" onPress={signOut} />
          <Button label={busy ? 'Menyimpan…' : 'Simpan profil'} onPress={save} busy={busy} disabled={name.trim().length < 2} />
        </View>
      </Panel>

      <View className="flex-row border-b border-line" accessibilityRole="tablist">
        {TABS.map(([value, label]) => (
          <Pressable key={value} onPress={() => setTab(value)} accessibilityRole="tab" accessibilityState={{ selected: tab === value }}
            className={`-mb-px border-b-2 px-4 py-2.5 ${tab === value ? 'border-teal' : 'border-transparent'}`}>
            <Text className={`font-poppins-semibold text-sm ${tab === value ? 'text-teal' : 'text-muted'}`}>{label}</Text>
          </Pressable>
        ))}
      </View>
    </View>
  );

  return tab === 'posts'
    ? <PostFeed key="posts" path={`/posts?author=${me.id}`} header={header} empty="Kamu belum menulis postingan." />
    : <PostFeed key="saved" path="/me/bookmarks" header={header} empty="Belum ada postingan yang kamu simpan." />;
}
