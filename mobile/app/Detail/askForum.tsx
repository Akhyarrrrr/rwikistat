import React,{useRef,useState} from 'react';
import {Text,View} from 'react-native';
import {useRouter} from 'expo-router';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';
import {File} from 'expo-file-system';
import {useAuth} from '@/context/authContext';
import {apiFetch} from '@/lib/api';
import {draftKey} from '@/lib/learning';
import {useDraft} from '@/lib/useDraft';
import {useScreenActive} from '@/lib/useScreenActive';
import {AccountGate,Button,Field,Loading,Notice,Page,RemoteImage,s} from '@/components/ui';

export default function AskForum(){const {user}=useAuth();return <Page title="Tulis diskusi" back><AccountGate><PostComposer key={user?.uid}/></AccountGate></Page>;}
function PostComposer(){
  const {user}=useAuth();const router=useRouter();const active=useScreenActive();const draft=useDraft(draftKey(user?.uid,'forum-post',1),{title:'',topics:'',images:[] as string[]});const [busy,setBusy]=useState(false);const [processing,setProcessing]=useState(false);const [error,setError]=useState('');const locked=useRef(false);
  const pick=async()=>{
    if(locked.current||draft.value.images.length>=3)return;locked.current=true;setProcessing(true);setError('');
    try{
      const permission=await ImagePicker.requestMediaLibraryPermissionsAsync();if(!permission.granted)throw new Error('Izinkan akses foto di pengaturan iPhone untuk memilih lampiran.');
      const result=await ImagePicker.launchImageLibraryAsync({mediaTypes:['images'],allowsEditing:false,quality:1});if(result.canceled||!result.assets?.[0])return;
      const asset=result.assets[0];
      // Re-encode HEIC and other gallery formats so MIME matches the uploaded JPEG.
      const resize=asset.width>=asset.height?{width:Math.min(asset.width||1280,1280)}:{height:Math.min(asset.height||1280,1280)};
      const image=await ImageManipulator.manipulateAsync(asset.uri,[{resize}],{format:ImageManipulator.SaveFormat.JPEG,compress:.8});
      if(new File(image.uri).size>5*1024*1024)throw new Error('Gambar masih lebih dari 5 MB. Pilih gambar yang lebih kecil.');
      draft.setValue(value=>({...value,images:[...value.images,image.uri]}));
    }catch(failure){setError(failure instanceof Error?failure.message:'Foto gagal diproses. Pilih foto lain.');}finally{locked.current=false;setProcessing(false);}
  };
  const send=async()=>{
    if(locked.current)return;setError('');if(!draft.value.title.trim()||!draft.value.topics.trim()){setError('Isi judul dan pembahasan diskusi.');return;}
    locked.current=true;setBusy(true);
    try{
      const form=new FormData();form.append('title',draft.value.title.trim());form.append('topics',draft.value.topics.trim());
      for(const [index,uri] of draft.value.images.entries()){
        if(!new File(uri).exists)throw new Error('Salah satu lampiran sudah tidak tersedia di perangkat. Hapus lampiran tersebut lalu pilih ulang. Draft teks tetap tersimpan.');
        form.append('images',{uri,name:`lampiran-${index+1}.jpg`,type:'image/jpeg'} as unknown as Blob);
      }
      const result=await(await apiFetch('/api/forum',{method:'POST',body:form})).json();await draft.reset();if(active.current)router.replace({pathname:'/Detail/detailForum',params:{id:result.id}});
    }catch(failure){setError(failure instanceof Error?failure.message:'Diskusi belum terkirim. Draft tetap tersimpan.');}finally{locked.current=false;setBusy(false);}
  };
  if(!draft.ready)return <Loading label="Memuat draft diskusi…"/>;
  return <View style={s.section}><Text style={s.title}>Apa yang sedang kamu pelajari?</Text><Text style={s.body}>Sertakan data, kode, atau hasil yang membuatmu bingung agar pembahasan lebih jelas.</Text><Field label="Judul" value={draft.value.title} onChangeText={title=>draft.setValue(value=>({...value,title}))} maxLength={200} editable={!busy&&!processing}/><Field label="Isi diskusi" multiline value={draft.value.topics} onChangeText={topics=>draft.setValue(value=>({...value,topics}))} maxLength={50000} editable={!busy&&!processing} style={{minHeight:210}}/>{draft.value.images.map((uri,index)=><View key={uri} style={s.card}><RemoteImage uri={uri} label={`Lampiran ${index+1}`}/><Button title={`Hapus lampiran ${index+1}`} secondary disabled={busy||processing} onPress={()=>draft.setValue(value=>({...value,images:value.images.filter((_image,i)=>i!==index)}))}/></View>)}<Button title={`Tambah foto · ${draft.value.images.length}/3`} secondary busy={processing} disabled={busy||draft.value.images.length>=3} onPress={()=>void pick()}/><Text style={s.small}>Maksimal 3 foto. Foto diubah ke JPEG dan diperkecil sebelum dikirim. Draft disimpan pada perangkat ini.</Text><Notice error message={draft.storageError||error}/><Button title="Terbitkan diskusi" busy={busy} disabled={processing} onPress={()=>void send()}/></View>;
}
