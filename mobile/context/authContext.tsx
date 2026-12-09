import React, {createContext, useCallback, useContext, useEffect, useRef, useState} from 'react';
import {onAuthStateChanged, signInWithEmailAndPassword, signOut, type User as FirebaseUser} from 'firebase/auth';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {auth} from '../firebase';
import {apiFetch, mediaUrl} from '../lib/api';

type Profile = {uid:string;name:string;npm:string;profilePicture:string;displayName:string;photoURL:string;email:string;role:string;verified:boolean};
type AuthContextType = {user:Profile|null;isAuth:boolean;initializing:boolean;getAccessToken:()=>Promise<string|null>;login:(email:string,password:string)=>Promise<void>;logout:()=>Promise<void>;getUser:()=>Promise<Profile|null>;errorMessage:string|null};
const AuthContext=createContext<AuthContextType|undefined>(undefined);
const basicProfile=(user:FirebaseUser):Profile=>({uid:user.uid,name:user.displayName||'Mahasiswa',displayName:user.displayName||'Mahasiswa',email:user.email||'',npm:'',photoURL:'',profilePicture:'',role:'user',verified:false});

export function AuthProvider({children}:{children:React.ReactNode}) {
  const [user,setUser]=useState<Profile|null>(null);
  const [initializing,setInitializing]=useState(true);
  const [errorMessage,setErrorMessage]=useState<string|null>(null);
  const pending=useRef<{uid:string;promise:Promise<Profile>}|null>(null);
  const synchronize=useCallback((firebaseUser:FirebaseUser)=>{
    if(pending.current?.uid===firebaseUser.uid)return pending.current.promise;
    const promise=(async()=>{
      const profile=await (await apiFetch('/api/auth/me',{method:'POST'})).json();
      if(auth.currentUser?.uid!==firebaseUser.uid)throw new Error('Sesi telah berubah.');
      const value:Profile={...profile,uid:firebaseUser.uid,name:profile.displayName||'Mahasiswa',npm:profile.nim||'',profilePicture:mediaUrl(profile.photoURL),photoURL:mediaUrl(profile.photoURL)};
      setUser(value);setErrorMessage(null);return value;
    })().finally(()=>{if(pending.current?.promise===promise)pending.current=null;});
    pending.current={uid:firebaseUser.uid,promise};return promise;
  },[]);
  useEffect(()=>{
    let active=true;
    void AsyncStorage.multiRemove(['user','accessToken']);
    const unsubscribe=onAuthStateChanged(auth,async firebaseUser=>{
      if(!active)return;
      if(!firebaseUser){setUser(null);setErrorMessage(null);setInitializing(false);return;}
      setUser(previous=>previous?.uid===firebaseUser.uid?previous:basicProfile(firebaseUser));
      try{await synchronize(firebaseUser);}
      catch(error){if(active&&auth.currentUser?.uid===firebaseUser.uid)setErrorMessage(error instanceof Error?error.message:'Profil belum dapat disinkronkan.');}
      finally{if(active)setInitializing(false);}
    });
    return()=>{active=false;unsubscribe();};
  },[synchronize]);
  const getAccessToken=useCallback(async()=>auth.currentUser?.getIdToken()??null,[]);
  const getUser=useCallback(async()=>{
    if(!auth.currentUser)return null;
    try{return await synchronize(auth.currentUser);}
    catch(error){setErrorMessage(error instanceof Error?error.message:'Profil belum dapat dimuat.');return null;}
  },[synchronize]);
  const login=useCallback(async(email:string,password:string)=>{
    setErrorMessage(null);
    let result;
    try{result=await signInWithEmailAndPassword(auth,email.trim().includes('@')?email.trim():`${email.trim()}@example.com`,password);}
    catch{throw new Error('Email atau kata sandi salah, atau layanan akun lokal belum terhubung.');}
    setUser(basicProfile(result.user));
    try{await synchronize(result.user);}
    catch(error){setErrorMessage(error instanceof Error?error.message:'Profil belum tersinkron. Sesi akun tetap tersimpan.');}
  },[synchronize]);
  const logout=useCallback(async()=>{await signOut(auth);setUser(null);setErrorMessage(null);},[]);
  return <AuthContext.Provider value={{user,isAuth:!!user,initializing,getAccessToken,getUser,login,logout,errorMessage}}>{children}</AuthContext.Provider>;
}
export function useAuth(){const context=useContext(AuthContext);if(!context)throw new Error('useAuth must be used within AuthProvider');return context;}
