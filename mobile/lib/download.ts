import {Platform,Share} from 'react-native';
import {File,Paths} from 'expo-file-system';
import {auth} from '@/firebase';
import {mediaUrl} from './api';

export async function downloadImage(url:string,name:string){
  const uri=mediaUrl(url);if(!uri)throw new Error('Alamat unduhan tidak tersedia.');
  const token=await auth.currentUser?.getIdToken();if(!token)throw new Error('Masuk kembali untuk mengunduh grafik.');
  const file=new File(Paths.cache,`rwikistat-${Date.now()}-${name.replace(/[^a-z0-9_-]/gi,'_').slice(0,60)}.png`);
  try{
    await File.downloadFileAsync(uri,file,{headers:{Authorization:`Bearer ${token}`}});
    if(Platform.OS==='ios')await Share.share({url:file.uri,title:name});
    else await File.preview(file,{mimeType:'image/png',title:name});
  }catch(error){if(file.exists)file.delete();throw error;}
}
