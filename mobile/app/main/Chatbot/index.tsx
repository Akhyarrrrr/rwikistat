import React,{useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {Alert,Text,View} from 'react-native';
import {useLocalSearchParams,useRouter} from 'expo-router';
import * as Clipboard from 'expo-clipboard';
import {useAuth} from '@/context/authContext';
import {apiFetch,jsonRequest} from '@/lib/api';
import {cleanContext,draftKey,type HelpContext} from '@/lib/learning';
import {useDraft} from '@/lib/useDraft';
import {useResource} from '@/lib/useResource';
import {useScreenActive} from '@/lib/useScreenActive';
import MarkdownBody from '@/components/MarkdownBody';
import {AccountGate,Button,Field,Loading,Notice,Page,s,colors} from '@/components/ui';

type ChatRecord={id:string;message:string;response:string;context?:HelpContext};
const contextLabels:Record<keyof HelpContext,string>={lessonId:'ID pelajaran',lessonTitle:'Pelajaran',question:'Pertanyaan / soal',code:'Kode R',error:'Pesan kesalahan'};
const contextLimits:Record<keyof HelpContext,number>={lessonId:100,lessonTitle:200,question:5000,code:20000,error:4000};

export default function Chatbot(){const {user}=useAuth();return <Page title="Bantuan belajar"><View style={s.section}><Text style={s.title}>Bahas langkah yang belum jelas.</Text><Text style={s.body}>Tanyakan konsep statistik atau kode R. Untuk konteks dari pelajaran, tinjau dulu isi yang akan dikirim.</Text></View><AccountGate action="Masuk untuk bertanya dan menyimpan riwayat percakapan pribadi."><ChatContent key={user?.uid}/></AccountGate></Page>;}

function ChatContent(){
  const {user}=useAuth();const params=useLocalSearchParams<{context?:string}>();const router=useRouter();const active=useScreenActive();const draft=useDraft(draftKey(user?.uid,'chat-message',1),{message:''});
  const currentContextSource=useRef(params.context);
  useEffect(()=>{currentContextSource.current=params.context;},[params.context]);
  const incoming=useMemo(()=>{try{const parsed=params.context?cleanContext(JSON.parse(params.context)):null;return {value:parsed&&Object.keys(parsed).length?parsed:null,error:''};}catch{return {value:null,error:'Konteks tidak dapat dibaca. Kembali ke pelajaran untuk menyiapkannya lagi.'};}},[params.context]);
  const [editedContext,setEditedContext]=useState<{source:string|undefined;value:HelpContext|null}|null>(null);
  const context=editedContext&&editedContext.source===params.context?editedContext.value:incoming.value;
  const setContext=(value:HelpContext|null|((previous:HelpContext|null)=>HelpContext|null))=>setEditedContext({source:params.context,value:typeof value==='function'?value(context):value});
  const [busy,setBusy]=useState(false);const [deleting,setDeleting]=useState(false);const [requestError,setError]=useState('');const [notice,setNotice]=useState('');const [sent,setSent]=useState<ChatRecord[]>([]);const locked=useRef(false);
  const error=requestError||incoming.error;
  const history=useResource(useCallback(async()=>{const data=await(await apiFetch(`/api/chatbot/chats/${encodeURIComponent(user!.uid)}`)).json();if(!Array.isArray(data))throw new Error('Riwayat percakapan belum dapat dibaca.');return data as ChatRecord[];},[user]),!!user);
  const send=async()=>{
    const message=draft.value.message.trim()||context?.question?.trim()||'';
    if(locked.current||!message)return;locked.current=true;setBusy(true);setError('');setNotice('');
    const reviewed=context?cleanContext(context):null;
    try{
      for(const [key,value] of Object.entries(reviewed||{}))if(value.length>contextLimits[key as keyof HelpContext])throw new Error(`${contextLabels[key as keyof HelpContext]} maksimal ${contextLimits[key as keyof HelpContext]} karakter. Perpendek konteks sebelum mengirim.`);
      const result=await jsonRequest<{response:string}>('/api/chatbot/chat',{userMessage:message,...(reviewed&&Object.keys(reviewed).length?{context:reviewed,contextReviewed:true}:{})});
      setSent(value=>[...value,{id:`local-${Date.now()}`,message,response:result.response,...(reviewed?{context:reviewed}:{})}]);
      await draft.reset();setContext(null);if(active.current&&currentContextSource.current===params.context)router.setParams({context:''});void history.reload();
    }catch(failure){setError(failure instanceof Error?failure.message:'AI belum dapat menjawab. Pesan dan konteks tetap tersedia untuk dicoba lagi.');}finally{locked.current=false;setBusy(false);}
  };
  const remove=()=>Alert.alert('Hapus seluruh percakapan?','Riwayat AI akunmu akan dihapus dari semua perangkat.',[{text:'Batal',style:'cancel'},{text:'Hapus',style:'destructive',onPress:()=>{
    if(locked.current||!user)return;locked.current=true;setDeleting(true);setError('');
    void apiFetch(`/api/chatbot/chats/${encodeURIComponent(user.uid)}`,{method:'DELETE'}).then(()=>{setSent([]);setNotice('Percakapan dihapus.');return history.reload();}).catch(failure=>setError(failure.message)).finally(()=>{locked.current=false;setDeleting(false);});
  }}]);
  const records=[...(history.data||[]),...sent.filter(entry=>!history.data?.some(item=>item.message===entry.message&&item.response===entry.response))];
  return <View style={{gap:20}}><Notice error message={history.error} retry={()=>void history.reload()}/>{history.loading&&!history.data&&<Loading label="Memuat percakapan…"/>}{!history.loading&&records.length===0&&<Notice message="Belum ada percakapan. Tulis pertanyaan pertamamu di bawah."/>}{records.map(record=><View key={record.id} style={{gap:12}}><View style={[s.card,{backgroundColor:colors.soft}]}><Text style={s.label}>Kamu</Text><Text selectable style={s.body}>{record.message}</Text>{record.context&&<SentContext context={record.context}/>}</View><View style={s.card}><Text style={s.label}>Bantuan RWikiStat</Text><MarkdownBody content={record.response}/><Button title="Salin jawaban" secondary onPress={()=>void Clipboard.setStringAsync(record.response).then(()=>setNotice('Jawaban disalin.')).catch(()=>setError('Jawaban gagal disalin.'))}/></View></View>)}{context&&<View style={s.card}><Text style={s.heading}>Tinjau konteks sebelum mengirim</Text><Text style={s.body}>Hanya isian berikut yang dilampirkan bersama pertanyaanmu. Ubah atau hapus bagian yang tidak diperlukan.</Text>{(Object.keys(context) as (keyof HelpContext)[]).map(key=><Field key={key} label={contextLabels[key]} value={context[key]||''} multiline={key==='question'||key==='code'||key==='error'} maxLength={contextLimits[key]} autoCapitalize="none" autoCorrect={false} editable={!busy&&!deleting} onChangeText={text=>setContext(value=>({...value,[key]:text}))}/>)}<Button title="Lepas konteks" secondary disabled={busy||deleting} onPress={()=>{setContext(null);router.setParams({context:''});}}/></View>}<View style={s.card}><Field label="Pertanyaanmu" multiline value={draft.value.message} onChangeText={message=>draft.setValue({message})} placeholder={context?.question||'Misalnya: kapan memakai median?'} maxLength={8000} editable={draft.ready&&!busy&&!deleting}/><Notice error message={error||draft.storageError}/><Notice message={notice}/><Button title={context?'Kirim pertanyaan dan konteks':'Kirim pertanyaan'} busy={busy} disabled={!draft.ready||deleting||!(draft.value.message.trim()||context?.question?.trim())} onPress={()=>void send()}/><Text style={s.small}>AI memakai hingga 10 pasang pesan dan jawaban sebelumnya. Lampiran konteks lama tidak dikirim ulang. Latihan tetap dinilai oleh pemeriksa pelajaran.</Text></View><Button title="Hapus percakapan" secondary busy={deleting} disabled={busy||history.loading||records.length===0} onPress={remove}/></View>;
}

function SentContext({context}:{context:HelpContext}){const [open,setOpen]=useState(false);return <View style={{gap:8}}><Button title={open?'Tutup konteks terkirim':'Lihat konteks yang dikirim'} secondary onPress={()=>setOpen(!open)}/>{open&&(Object.entries(context) as [keyof HelpContext,string][]).map(([key,value])=><View key={key}><Text style={s.label}>{contextLabels[key]}</Text><Text selectable style={key==='code'?s.code:s.small}>{value}</Text></View>)}</View>;}
