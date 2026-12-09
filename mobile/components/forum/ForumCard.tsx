import React,{useRef,useState} from 'react';
import {Alert,Text,View} from 'react-native';
import {useRouter} from 'expo-router';
import {useAuth} from '@/context/authContext';
import {apiFetch,mediaUrl} from '@/lib/api';
import {dateLabel,type ForumPost} from '@/lib/forum';
import ReactionBar from './ReactionBar';
import {Button,Notice,RemoteImage,s} from '../ui';

export default function ForumCard({post,detail=false,onChange,onDeleted,onDeleting}:{post:ForumPost;detail?:boolean;onChange?:()=>void;onDeleted?:()=>void;onDeleting?:()=>void}){
  const router=useRouter();const {user}=useAuth();const [error,setError]=useState('');const [busy,setBusy]=useState(false);const locked=useRef(false);const [cleanupPending,setCleanupPending]=useState(false);
  const deleting=post.data.deleting||cleanupPending;
  const remove=()=>Alert.alert('Hapus diskusi?','Diskusi, komentar, dan lampirannya akan dihapus. Tindakan ini tidak dapat dibatalkan.',[{text:'Batal',style:'cancel'},{text:'Hapus',style:'destructive',onPress:()=>{if(locked.current)return;locked.current=true;setBusy(true);setError('');setCleanupPending(true);onDeleting?.();void apiFetch(`/api/forum/${encodeURIComponent(post.id)}`,{method:'DELETE'}).then(()=>onDeleted?.()).catch(failure=>setError(failure.message)).finally(()=>{locked.current=false;setBusy(false);});}}]);
  if(deleting)return <View style={s.card}><Text style={s.heading}>{post.data.title}</Text><Notice message={post.data.cleanupNotice||'Penghapusan diskusi belum selesai. Coba hapus kembali untuk membersihkan lampiran dan komentar.'}/>{(user?.uid===post.data.uid||user?.role==='admin')&&onDeleted&&<Button title={busy?'Menghapus…':'Coba hapus kembali'} secondary onPress={remove} busy={busy}/>}<Notice error message={error}/></View>;
  return <View style={s.card}><View style={s.row}><Text style={s.label}>{post.user?.displayName||'Mahasiswa'}{post.user?.verified?' · Terverifikasi':''}</Text><Text style={s.small}>{dateLabel(post.data.createdAt)}</Text></View>{detail?<Text style={s.title}>{post.data.title}</Text>:<Button title={post.data.title} secondary onPress={()=>router.push({pathname:'/Detail/detailForum',params:{id:post.id}})}/>}<Text selectable style={s.body}>{detail?post.data.topics:post.data.topics.slice(0,250)+(post.data.topics.length>250?'…':'')}</Text>{(detail?post.data.images:post.data.images?.slice(0,1))?.map((url,index)=><RemoteImage key={url} uri={mediaUrl(url)} label={`Lampiran diskusi ${index+1}`}/>)}<ReactionBar post={post} onChange={onChange}/>{(user?.uid===post.data.uid||user?.role==='admin')&&onDeleted&&<Button title="Hapus diskusi" secondary onPress={remove} busy={busy}/>}<Notice error message={error}/></View>;
}
