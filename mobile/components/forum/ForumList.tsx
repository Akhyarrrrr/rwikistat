import React,{useCallback,useState} from 'react';
import {RefreshControl,Text,View} from 'react-native';
import {useRouter} from 'expo-router';
import {useAuth} from '@/context/authContext';
import {fetchForumPages} from '@/lib/api';
import type {ForumPost} from '@/lib/forum';
import {useResource} from '@/lib/useResource';
import ForumCard from './ForumCard';
import {AccountGate,Button,Field,Loading,Notice,Page,s,colors} from '../ui';

export default function ForumList({mode='all'}:{mode?:'all'|'posted'|'bookmarks'}){
  const {user}=useAuth();const router=useRouter();const [query,setQuery]=useState('');const [search,setSearch]=useState('');const [sort,setSort]=useState('newest');const [sortOpen,setSortOpen]=useState(false);
  const path=mode==='all'?'/api/forum':`/api/forum/${mode}/${encodeURIComponent(user?.uid||'')}`;
  const resource=useResource(useCallback(async()=>await fetchForumPages(`${path}?query=${encodeURIComponent(search)}&sort=${sort}`,mode==='bookmarks'?'bookmarks':'forumData') as ForumPost[],[path,mode,search,sort]),!!user);
  const title=mode==='posted'?'Diskusi saya':mode==='bookmarks'?'Diskusi tersimpan':'Forum diskusi';
  const sorts=[['newest','Terbaru'],['oldest','Terlama'],['mostLiked','Paling disukai'],['mostBookmarked','Paling disimpan']];
  return <Page title={title} back={mode!=='all'} refreshControl={<RefreshControl refreshing={resource.loading} onRefresh={()=>void resource.reload()} tintColor={colors.green}/>}><View style={s.section}><Text style={s.title}>{mode==='all'?'Belajar bersama.':title}</Text><Text style={s.body}>{mode==='all'?'Tanyakan bagian yang sulit, bagikan kode, dan diskusikan hasil statistik.':mode==='posted'?'Pertanyaan dan pembahasan yang kamu mulai.':'Buka kembali pembahasan yang ingin kamu pelajari.'}</Text></View><AccountGate action="Masuk untuk membaca dan mengikuti diskusi."><View style={s.section}><Field label="Cari diskusi" value={query} onChangeText={setQuery} maxLength={100} onSubmitEditing={()=>setSearch(query.trim())} returnKeyType="search"/><View style={s.row}><Button title="Cari" onPress={()=>setSearch(query.trim())}/><Button title="Urutkan" secondary onPress={()=>setSortOpen(!sortOpen)}/><Button title="Tulis diskusi" secondary onPress={()=>router.push('/Detail/askForum')}/></View>{sortOpen&&<View style={s.row}>{sorts.map(([value,label])=><Button key={value} title={label} secondary={sort!==value} onPress={()=>{setSort(value);setSortOpen(false);}}/>)}</View>}</View><Notice error message={resource.error} retry={()=>void resource.reload()}/>{resource.loading&&!resource.data&&<Loading label="Memuat diskusi…"/>}{resource.data?.length===0&&<Notice message={search?'Tidak ada diskusi yang cocok.':'Belum ada diskusi dalam daftar ini.'}/>}<View style={{gap:18}}>{resource.data?.map(post=><ForumCard key={post.id} post={post} onChange={()=>void resource.reload()} onDeleted={mode==='posted'||post.data.deleting?()=>void resource.reload():undefined}/>)}</View></AccountGate></Page>;
}
