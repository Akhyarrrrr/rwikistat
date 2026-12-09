import React,{useRef,useState} from 'react';
import {Text,View} from 'react-native';
import {useAuth} from '@/context/authContext';
import {jsonRequest} from '@/lib/api';
import {forumCounts} from '@/lib/learning';
import type {ForumPost} from '@/lib/forum';
import {Button,Notice,s} from '../ui';

export default function ReactionBar({post,onChange}:{post:ForumPost;onChange?:()=>void}){
  const {user}=useAuth();const [override,setOverride]=useState<{source:ForumPost;liked:boolean;bookmarked:boolean;counts:ReturnType<typeof forumCounts>}|null>(null);const [busy,setBusy]=useState('');const [error,setError]=useState('');const locked=useRef(false);
  const liked=override?.source===post?override.liked:post.data.likedBy?.includes(user?.uid||'')||false;
  const bookmarked=override?.source===post?override.bookmarked:post.data.bookmarks?.includes(user?.uid||'')||false;
  const counts=override?.source===post?override.counts:forumCounts(post);
  const react=async(kind:'like'|'bookmark')=>{
    if(locked.current)return;locked.current=true;setBusy(kind);setError('');const selected=kind==='like'?liked:bookmarked;
    try{await jsonRequest(`/api/forum/${selected?'un':''}${kind}/${encodeURIComponent(post.id)}`,{});setOverride({source:post,liked:kind==='like'?!selected:liked,bookmarked:kind==='bookmark'?!selected:bookmarked,counts:{...counts,[kind==='like'?'likes':'bookmarks']:Math.max(0,counts[kind==='like'?'likes':'bookmarks']+(selected?-1:1))}});onChange?.();}
    catch(failure){setError(failure instanceof Error?failure.message:'Reaksi belum tersimpan.');}finally{locked.current=false;setBusy('');}
  };
  return <View style={{gap:10}}><View style={s.row}><Button title={`${liked?'Disukai':'Suka'} · ${counts.likes}`} secondary={!liked} busy={busy==='like'} disabled={!!busy} onPress={()=>void react('like')}/><Button title={`${bookmarked?'Disimpan':'Simpan'} · ${counts.bookmarks}`} secondary={!bookmarked} busy={busy==='bookmark'} disabled={!!busy} onPress={()=>void react('bookmark')}/><Text style={s.small}>{counts.comments} komentar</Text></View><Notice error message={error}/></View>;
}
