import React, { useCallback, useState } from 'react';
import { Image, Pressable, RefreshControl, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import { LinearGradient } from 'expo-linear-gradient';
import { apiFetch } from '@/lib/api';
import { useAuth } from '@/context/authContext';
import { useResource } from '@/lib/useResource';
import { AccountGate, Loading, Notice, Page } from '@/components/ui';
import type { ModuleEntry } from '@/lib/modules';

const logo = require('../../../assets/images/icon.png');

export default function Materi() {
  const router = useRouter();
  const { user } = useAuth();
  const [query, setQuery] = useState('');
  const modules = useResource(useCallback(async () => {
    const entries: ModuleEntry[] = await (await apiFetch('/api/modul')).json();
    return entries.filter(entry => !entry.data.deleting);
  }, []), !!user, user?.uid);
  const needle = query.trim().toLowerCase();
  const visible = (modules.data || []).filter(({ data }) =>
    (data.namaModul + ' ' + data.judulModul).toLowerCase().includes(needle)
  );

  return <Page title="Belajar Statistika" refreshControl={user ? <RefreshControl refreshing={modules.loading} onRefresh={() => void modules.reload()} tintColor="#38B68D"/> : undefined}>
    <AccountGate>
      <View style={styles.search}>
        <Image source={logo} style={styles.logo} accessibilityIgnoresInvertColors/>
        <TextInput style={styles.input} accessibilityLabel="Cari modul" placeholder="Cari Modul..." value={query} onChangeText={setQuery}/>
      </View>
      <Notice error message={modules.error} retry={() => void modules.reload()}/>
      {modules.loading && !modules.data && <Loading label="Memuat modul…"/>}
      {!modules.loading && !modules.error && visible.length === 0 && <Notice message="Modul tidak ditemukan."/>}
      {visible.map(({ id, data }) => <Pressable key={id} accessibilityRole="button" style={styles.card} onPress={() => router.push({ pathname: '/Detail/[moduleId]', params: { moduleId: id } })}>
        <LinearGradient style={styles.cardFill} colors={['#38B68D', '#01736C']}>
          <Text style={styles.chapter}>{data.namaModul}</Text>
          <Text style={styles.title}>{data.judulModul}</Text>
        </LinearGradient>
      </Pressable>)}
    </AccountGate>
  </Page>;
}

const styles = StyleSheet.create({
  search: { flexDirection: 'row', alignItems: 'center', gap: 12, paddingHorizontal: 14, paddingVertical: 6, backgroundColor: '#f3f4f6', borderColor: '#00726B', borderWidth: 1, borderRadius: 6 },
  logo: { width: 32, height: 32, borderRadius: 16 },
  input: { flex: 1, fontFamily: 'poppins', color: '#111827' },
  card: { borderRadius: 12, overflow: 'hidden', marginHorizontal: 10, marginBottom: 9 },
  cardFill: { minHeight: 160, justifyContent: 'flex-end', padding: 20 },
  chapter: { color: 'white', fontFamily: 'poppinsBold', fontSize: 24 },
  title: { color: 'white', fontFamily: 'poppins', fontSize: 18 },
});
