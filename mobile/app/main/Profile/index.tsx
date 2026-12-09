import React,{useState} from 'react';
import {Alert,Linking,Text,View} from 'react-native';
import {useRouter} from 'expo-router';
import {useAuth} from '@/context/authContext';
import {API_URL} from '@/lib/config';
import {AccountGate,Button,Notice,Page,RemoteImage,s} from '@/components/ui';

export default function Profile(){const {user}=useAuth();return <Page title="Profil"><AccountGate><ProfileContent key={user?.uid}/></AccountGate></Page>;}
function ProfileContent(){
  const {user,logout}=useAuth();const router=useRouter();const [busy,setBusy]=useState(false);const [error,setError]=useState('');
  const signOut=()=>Alert.alert('Keluar dari akun?','Riwayat grafik dan diskusi tetap tersimpan di akun.',[{text:'Batal',style:'cancel'},{text:'Keluar',onPress:()=>{setBusy(true);void logout().then(()=>router.replace('/main/Materi')).catch(failure=>setError(failure.message)).finally(()=>setBusy(false));}}]);
  return <View style={{gap:24}}><View style={s.section}>{!!user?.photoURL&&<View style={{width:80}}><RemoteImage uri={user.photoURL} label="Foto profil"/></View>}<Text style={s.title}>{user?.displayName||user?.name||'Mahasiswa'}</Text><Text style={s.body}>{user?.email}</Text>{user?.verified&&<Text style={s.small}>Akun terverifikasi</Text>}</View><View style={s.section}><Button title="Riwayat grafik" secondary onPress={()=>router.push('/Detail/history')}/><Button title="Diskusi saya" secondary onPress={()=>router.push('/Detail/post')}/><Button title="Diskusi tersimpan" secondary onPress={()=>router.push('/Detail/bookmark')}/><Button title="Tentang RWikiStat" secondary onPress={()=>router.push('/Detail/about')}/>{user?.role==='admin'&&<><Text style={s.small}>Pengelolaan materi dan akun tersedia pada admin web.</Text><Button title="Buka admin web" secondary onPress={()=>void Linking.openURL(`http://${new URL(API_URL).hostname}:3000/verified`).catch(()=>setError('Admin web gagal dibuka. Periksa koneksi.'))}/></>}<Notice error message={error}/><Button title="Keluar" busy={busy} secondary onPress={signOut}/></View></View>;
}
