import React, { useCallback, useState } from 'react';
import { Linking, Text, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { apiFetch, mediaUrl } from '@/lib/api';
import { useAuth } from '@/context/authContext';
import { useResource } from '@/lib/useResource';
import type { ModuleEntry } from '@/lib/modules';
import MarkdownBody from '@/components/MarkdownBody';
import { AccountGate, Button, Loading, Notice, Page, s } from '@/components/ui';

export default function ModuleDetail() {
  const { moduleId } = useLocalSearchParams<{ moduleId: string }>();
  const { user } = useAuth();
  const router = useRouter();
  const [openError, setOpenError] = useState('');
  const resource = useResource(useCallback(async () =>
    await (await apiFetch('/api/modul/' + encodeURIComponent(moduleId))).json() as ModuleEntry,
  [moduleId]), !!user && !!moduleId, user?.uid);
  const data = resource.data?.data;
  const pdf = mediaUrl(data?.pdfPath);
  return <Page title={data?.namaModul || 'Modul'} back><AccountGate>
    {resource.loading && <Loading/>}
    <Notice error message={resource.error} retry={() => void resource.reload()}/>
    {data && <View style={s.section}>
      <Text style={s.title}>{data.judulModul}</Text>
      {pdf && <Button title="Buka PDF" secondary onPress={() => void Linking.openURL(pdf).catch(() => setOpenError('PDF belum dapat dibuka.'))}/>}
      {data.codeSampel && <Button title="Buka R Compiler" onPress={() => router.push({ pathname: '/Detail/compilerModul', params: { moduleId, title: data.namaModul } })}/>}
      <Notice error message={openError}/>
      <MarkdownBody content={data.textMarkdown || data.textData || ''}/>
    </View>}
  </AccountGate></Page>;
}
