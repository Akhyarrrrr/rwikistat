import React,{useState} from 'react';
import {Text,View} from 'react-native';
import {useRouter} from 'expo-router';
import {cleanContext,type HelpContext} from '@/lib/learning';
import {Button,Field,s} from './ui';

export default function ContextualHelp(context:HelpContext){
  const [open,setOpen]=useState(false);const [question,setQuestion]=useState(context.question||'');const router=useRouter();
  return <View style={{gap:10}}><Button title={open?'Tutup bantuan':'Tanyakan bagian ini ke AI'} secondary onPress={()=>setOpen(!open)}/>{open&&<View style={s.card}><Text style={s.heading}>Siapkan pertanyaan</Text><Text style={s.body}>Konteks pelajaran dan kode akan ditampilkan di halaman bantuan. Tinjau isinya sebelum menekan Kirim.</Text><Field label="Pertanyaanmu" value={question} onChangeText={setQuestion} multiline maxLength={5000}/><Button title="Tinjau di bantuan AI" onPress={()=>router.push({pathname:'/main/Chatbot',params:{context:JSON.stringify(cleanContext({...context,question}))}})}/></View>}</View>;
}
