import React, {useState} from 'react';
import {Text,View} from 'react-native';
import {useLocalSearchParams,useRouter,type Href} from 'expo-router';
import {useAuth} from '@/context/authContext';
import {publicFetch} from '@/lib/api';
import {safeReturnPath} from '@/lib/learning';
import {useScreenActive} from '@/lib/useScreenActive';
import {Brand,Button,Field,Notice,Page,s} from '@/components/ui';

export default function AuthScreen(){
  const {returnTo}=useLocalSearchParams<{returnTo:string}>();const router=useRouter();const {login,user}=useAuth();const active=useScreenActive();
  const [register,setRegister]=useState(false);const [name,setName]=useState('');const [email,setEmail]=useState('');const [password,setPassword]=useState('');const [show,setShow]=useState(false);const [busy,setBusy]=useState(false);const [error,setError]=useState('');
  const submit=async()=>{
    if(busy)return;setError('');
    if(!email.trim()||!password){setError('Isi NIM atau email dan kata sandi.');return;}
    if(register&&(name.trim().length<2||password.length<8)){setError('Nama minimal 2 karakter dan kata sandi minimal 8 karakter.');return;}
    setBusy(true);
    try{
      if(register)await publicFetch('/api/auth/register',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({name:name.trim(),email:email.trim(),password})});
      const identity = email.trim();
      await login(!register && /^\d{13}$/.test(identity) ? identity + '@example.com' : identity,password);if(active.current)router.replace(safeReturnPath(returnTo) as Href);
    }catch(failure){setError(failure instanceof Error?failure.message:'Akun belum dapat digunakan. Coba lagi.');}finally{setBusy(false);}
  };
  return <Page title={register?'Daftar akun':'Masuk'} back><Brand/><View style={s.section}><Text style={s.title}>{register?'Daftar RWikiStat':'Selamat Datang Statistikawan'}</Text><Text style={s.body}>Masuk untuk membaca modul dan memakai R Compiler.</Text></View>{user&&<View style={s.section}><Notice message={`Sesi aktif: ${user.email}`}/><Button title="Kembali ke belajar" onPress={()=>router.replace(safeReturnPath(returnTo) as Href)}/></View>}<View style={s.section}>{register&&<Field label="Nama" value={name} onChangeText={setName} autoComplete="name" maxLength={100} editable={!busy}/>}<Field label={register?'Email':'NIM atau email'} value={email} onChangeText={setEmail} autoCapitalize="none" keyboardType="email-address" autoComplete="email" maxLength={254} editable={!busy}/><Field label="Kata sandi" value={password} onChangeText={setPassword} secureTextEntry={!show} autoCapitalize="none" autoCorrect={false} maxLength={128} autoComplete={register?'new-password':'current-password'} editable={!busy} help={register?'Minimal 8 karakter.':''}/><Button title={show?'Sembunyikan kata sandi':'Tampilkan kata sandi'} secondary onPress={()=>setShow(!show)} disabled={busy}/><Notice error message={error}/><Button title={register?'Daftar dan masuk':'Masuk'} onPress={()=>void submit()} busy={busy}/><Button title={register?'Sudah punya akun? Masuk':'Belum punya akun? Daftar'} secondary onPress={()=>{setRegister(!register);setError('');}} disabled={busy}/></View></Page>;
}
