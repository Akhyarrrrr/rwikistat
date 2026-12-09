import React,{useCallback,useRef,useState} from 'react';
import {Text,View} from 'react-native';
import {useLocalSearchParams,useRouter} from 'expo-router';
import {useAuth} from '@/context/authContext';
import {apiFetch,jsonRequest} from '@/lib/api';
import {dateLabel,type ForumComment,type ForumPost} from '@/lib/forum';
import {draftKey} from '@/lib/learning';
import {useResource} from '@/lib/useResource';
import {useDraft} from '@/lib/useDraft';
import ForumCard from '@/components/forum/ForumCard';
import {AccountGate,Button,Field,Loading,Notice,Page,s} from '@/components/ui';

export default function DetailForum(){
  const params=useLocalSearchParams<{id?:string;forumId?:string}>();const id=params.id||params.forumId||'';const {user}=useAuth();const router=useRouter();const [deleting,setDeleting]=useState(false);
  const post=useResource(useCallback(async()=>{if(!id)throw new Error('ID diskusi tidak tersedia. Buka diskusi dari daftar.');return await(await apiFetch(`/api/forum/${encodeURIComponent(id)}`)).json() as ForumPost;},[id]),!!user,user?.uid);
  const comments=useResource(useCallback(async()=>await(await apiFetch(`/api/forum/${encodeURIComponent(id)}/comments`)).json() as ForumComment[],[id]),!!user&&!!id,user?.uid);
  return <Page title="Detail diskusi" back><AccountGate><Notice error message={post.error} retry={()=>void post.reload()}/>{post.loading&&!post.data&&<Loading/>}{post.data&&<View style={s.section}><ForumCard post={post.data} detail onChange={()=>void post.reload()} onDeleted={()=>router.replace('/main/Forum')} onDeleting={()=>setDeleting(true)}/>{!deleting&&<><Text style={s.heading}>Komentar · {comments.data?.length??post.data.commentsCount??0}</Text><CommentComposer key={`${user?.uid}:${id}`} id={id} onSent={()=>{void post.reload();void comments.reload();}}/><Notice error message={comments.error} retry={()=>void comments.reload()}/>{comments.loading&&!comments.data&&<Loading label="Memuat komentar…"/>}{comments.data?.length===0&&<Notice message="Belum ada komentar. Mulai pembahasannya."/>}{comments.data?.map(comment=><View key={comment.id} style={s.card}><View style={s.row}><Text style={s.label}>{comment.user?.displayName||'Mahasiswa'}</Text><Text style={s.small}>{dateLabel(comment.data.createdAt)}</Text></View><Text selectable style={s.body}>{comment.data.text}</Text></View>)}</>}</View>}</AccountGate></Page>;
}

function CommentComposer({id,onSent}:{id:string;onSent:()=>void}){
  const {user}=useAuth();const draft=useDraft(draftKey(user?.uid,`forum-comment:${id}`,1),{text:''});const [busy,setBusy]=useState(false);const [error,setError]=useState('');const locked=useRef(false);
  const send=async()=>{if(locked.current||!draft.value.text.trim())return;locked.current=true;setBusy(true);setError('');try{await jsonRequest(`/api/forum/${encodeURIComponent(id)}/comments`,{text:draft.value.text.trim()});await draft.reset();onSent();}catch(failure){setError(failure instanceof Error?failure.message:'Komentar belum terkirim. Draft tetap tersedia.');}finally{locked.current=false;setBusy(false);}};
  return <View style={{gap:12}}><Field label="Tulis komentar" multiline value={draft.value.text} maxLength={10000} onChangeText={text=>draft.setValue({text})} editable={draft.ready&&!busy}/><Notice error message={draft.storageError||error}/><Button title="Kirim komentar" busy={busy} disabled={!draft.ready||!draft.value.text.trim()} onPress={()=>void send()}/></View>;
}
