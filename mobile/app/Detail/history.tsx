import React,{useCallback,useState} from 'react';
import {Alert,Text,View} from 'react-native';
import {useAuth} from '@/context/authContext';
import {apiFetch,mediaUrl} from '@/lib/api';
import {downloadImage} from '@/lib/download';
import {dateLabel} from '@/lib/forum';
import {useResource} from '@/lib/useResource';
import {AccountGate,Button,Loading,Notice,Page,RemoteImage,s} from '@/components/ui';

type HistoryEntry={id:string;data:{fileName:string;url:string;status?:string;cleanupNotice?:string;createdAt?:{_seconds?:number;seconds?:number}}};
export default function HistoryPage(){const {user}=useAuth();return <Page title="Riwayat grafik" back><AccountGate><HistoryContent key={user?.uid}/></AccountGate></Page>;}
function HistoryContent(){
  const {user,getAccessToken}=useAuth();const [token,setToken]=useState('');const [busy,setBusy]=useState('');const [error,setError]=useState('');const [notice,setNotice]=useState('');
  const resource=useResource(useCallback(async()=>{const current=await getAccessToken();if(!current)throw new Error('Masuk kembali untuk melihat riwayat.');setToken(current);const data=await(await apiFetch(`/api/history/${encodeURIComponent(user!.uid)}`)).json();if(!Array.isArray(data))throw new Error('Riwayat belum dapat dibaca.');return data as HistoryEntry[];},[user,getAccessToken]),!!user);
  const remove=(entry:HistoryEntry)=>Alert.alert('Hapus grafik?',`${entry.data.fileName} akan dihapus dari riwayat akunmu.`,[{text:'Batal',style:'cancel'},{text:'Hapus',style:'destructive',onPress:()=>{if(busy)return;setBusy(entry.id);setError('');void apiFetch(`/api/history/${encodeURIComponent(entry.id)}`,{method:'DELETE'}).then(()=>{setNotice('Grafik dihapus.');return resource.reload();}).catch(failure=>setError(failure.message)).finally(()=>setBusy(''));}}]);
  const download=async(entry:HistoryEntry)=>{if(busy)return;setBusy(entry.id);setError('');try{await downloadImage(entry.data.url,entry.data.fileName);setNotice('Grafik diunduh. Pilih Simpan ke File pada lembar berbagi iPhone.');}catch(failure){setError(failure instanceof Error?failure.message:'Grafik gagal diunduh.');}finally{setBusy('');}};
  return <View style={{gap:18}}><Text style={s.title}>Hasil yang ingin kamu pelajari lagi.</Text><Text style={s.body}>Grafik tersimpan pada akun dan dapat dibuka dari perangkat lain.</Text><Notice error message={resource.error} retry={()=>void resource.reload()}/><Notice error message={error}/><Notice message={notice}/>{resource.loading&&!resource.data&&<Loading label="Memuat riwayat grafik…"/>}{resource.data?.length===0&&<Notice message="Belum ada grafik tersimpan. Jalankan praktik R, lalu simpan salah satu grafiknya."/>}{resource.data?.map(entry=><View key={entry.id} style={s.card}><Text style={s.heading}>{entry.data.fileName}</Text><Text style={s.small}>{dateLabel(entry.data.createdAt)}</Text>{entry.data.status==='uploading'||!entry.data.url?<Notice error message={entry.data.cleanupNotice||'Penyimpanan grafik belum selesai. Hapus entri ini sebelum mencoba lagi.'}/>:<><RemoteImage uri={mediaUrl(entry.data.url)} headers={{Authorization:`Bearer ${token}`}} label={entry.data.fileName}/><Button title="Unduh / bagikan PNG" secondary disabled={!!busy} onPress={()=>void download(entry)}/></>}<Button title="Hapus grafik" secondary busy={busy===entry.id} disabled={!!busy} onPress={()=>remove(entry)}/></View>)}</View>;
}
