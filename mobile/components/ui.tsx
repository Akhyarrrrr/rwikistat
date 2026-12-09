import React, {useState} from 'react';
import {ActivityIndicator, Image, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View, type TextInputProps} from 'react-native';
import {SafeAreaView} from 'react-native-safe-area-context';
import {Stack, useLocalSearchParams, usePathname, useRouter, type Href} from 'expo-router';
import {useAuth} from '@/context/authContext';

export const colors={green:'#00726b',ink:'#172e2b',muted:'#536661',line:'#d7e1dc',paper:'#f5f7f3',soft:'#e9f2e9',red:'#a12f27',white:'#ffffff'};
export const s=StyleSheet.create({
  body:{fontFamily:'poppins',fontSize:16,lineHeight:26,color:colors.ink},
  small:{fontFamily:'poppins',fontSize:13,lineHeight:21,color:colors.muted},
  label:{fontFamily:'poppinsSemiBold',fontSize:14,lineHeight:23,color:colors.ink},
  title:{fontFamily:'poppinsSemiBold',fontSize:28,lineHeight:38,color:colors.ink},
  heading:{fontFamily:'poppinsSemiBold',fontSize:20,lineHeight:29,color:colors.ink},
  section:{gap:14,marginBottom:28},
  row:{flexDirection:'row',flexWrap:'wrap',alignItems:'center',gap:10},
  card:{backgroundColor:colors.white,borderWidth:1,borderColor:colors.line,borderRadius:12,padding:18,gap:12},
  field:{borderColor:'#6d827a',borderWidth:1,borderRadius:8,paddingHorizontal:13,paddingVertical:12,fontSize:16,lineHeight:24,fontFamily:'poppins',color:colors.ink,backgroundColor:colors.white,minHeight:48},
  code:{fontFamily:Platform.OS==='ios' ? 'Menlo' : 'monospace',fontSize:14,lineHeight:23,color:colors.ink},
  divider:{height:1,backgroundColor:colors.line,marginVertical:16},
});

export function Page({title,children,back=false,refreshControl}:{title:string;children:React.ReactNode;back?:boolean;refreshControl?:React.ReactElement}) {
  const router=useRouter();
  const {user,errorMessage,getUser}=useAuth();
  return <SafeAreaView style={{flex:1,backgroundColor:colors.paper}} edges={['bottom']}>
    <Stack.Screen options={{title,headerStyle:{backgroundColor:colors.white},headerTintColor:colors.green,headerTitleStyle:{fontFamily:'poppinsSemiBold',fontSize:17},headerBackTitle:'Kembali',headerLeft:back ? ()=> <Pressable accessibilityRole="button" accessibilityLabel="Kembali" onPress={()=>router.canGoBack()?router.back():router.replace('/main/Materi')} style={{minWidth:44,minHeight:44,justifyContent:'center'}}><Text style={[s.label,{color:colors.green}]}>Kembali</Text></Pressable>:undefined}} />
    <KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios' ? 'padding' : 'height'} keyboardVerticalOffset={Platform.OS==='ios' ? 96 : 0}>
      <ScrollView keyboardShouldPersistTaps="handled" automaticallyAdjustKeyboardInsets contentContainerStyle={{padding:20,paddingBottom:36,width:'100%',maxWidth:800,alignSelf:'center'}} refreshControl={refreshControl}>{user&&errorMessage&&<View style={{marginBottom:16}}><Notice error message={`Profil belum tersinkron. ${errorMessage}`} retry={()=>void getUser()}/></View>}{children}</ScrollView>
    </KeyboardAvoidingView>
  </SafeAreaView>;
}

export function Button({title,onPress,secondary=false,disabled=false,busy=false,selected}:{title:string;onPress:()=>void;secondary?:boolean;disabled?:boolean;busy?:boolean;selected?:boolean}) {
  const [focused,setFocused]=useState(false);
  return <Pressable accessibilityRole="button" accessibilityState={{disabled:disabled||busy,busy,selected}} disabled={disabled||busy} onPress={onPress} onFocus={()=>setFocused(true)} onBlur={()=>setFocused(false)} style={({pressed})=>({minHeight:48,paddingHorizontal:17,paddingVertical:12,borderRadius:8,borderWidth:focused?3:1,borderColor:focused?colors.ink:colors.green,backgroundColor:secondary?colors.white:colors.green,opacity:disabled||busy?0.55:pressed?0.78:1,flexDirection:'row',gap:8,alignItems:'center',justifyContent:'center'})}>
    {busy&&<ActivityIndicator color={secondary?colors.green:colors.white} />}<Text style={[s.label,{color:secondary?colors.green:colors.white,textAlign:'center'}]}>{title}</Text>
  </Pressable>;
}

export function Field({label,help,...props}:TextInputProps&{label:string;help?:string}) {
  const [focused,setFocused]=useState(false);
  return <View style={{gap:6}}><Text style={s.label}>{label}</Text><TextInput accessibilityLabel={label} placeholderTextColor={colors.muted} {...props} onFocus={event=>{setFocused(true);props.onFocus?.(event);}} onBlur={event=>{setFocused(false);props.onBlur?.(event);}} style={[s.field,props.multiline?{minHeight:120,textAlignVertical:'top'}:null,props.style,focused?{borderColor:colors.green,borderWidth:2}:null]} />{help&&<Text style={s.small}>{help}</Text>}</View>;
}

export function Notice({message,error=false,retry}:{message:string;error?:boolean;retry?:()=>void}) {
  if (!message) return null;
  return <View accessibilityLiveRegion="polite" style={{padding:14,gap:10,backgroundColor:error?'#fff0ec':colors.soft,borderRadius:8,borderLeftWidth:3,borderLeftColor:error?colors.red:colors.green}}><Text selectable style={[s.body,{color:error?colors.red:colors.ink}]}>{message}</Text>{retry&&<Button title="Coba lagi" secondary onPress={retry} />}</View>;
}

export function Loading({label='Memuat…'}:{label?:string}) {return <View style={[s.row,{paddingVertical:24}]}><ActivityIndicator color={colors.green}/><Text style={s.body}>{label}</Text></View>;}

export function Brand() {return <Image accessibilityLabel="RWikiStat" source={require('../assets/images/logo-horizontal.png')} resizeMode="contain" style={{width:160,height:43,alignSelf:'flex-start',marginBottom:22}}/>;}

export function AccountGate({children,action='Masuk untuk menyimpan progres, menjalankan R, berdiskusi, dan memakai bantuan AI.'}:{children:React.ReactNode;action?:string}) {
  const {user,initializing}=useAuth(); const path=usePathname(); const router=useRouter();const params=useLocalSearchParams();
  const query=new URLSearchParams(Object.entries(params).filter(([key,value])=>key!=='returnTo'&&typeof value==='string') as [string,string][]).toString();
  if (initializing) return <Loading label="Memeriksa sesi…"/>;
  if (!user) return <View style={[s.card,{marginVertical:12}]}><Text style={s.heading}>Lanjut dengan akun</Text><Text style={s.body}>{action}</Text><Button title="Masuk atau daftar" onPress={()=>router.push({pathname:'/auth',params:{returnTo:query?`${path}?${query}`:path}})}/><Button title="Baca materi" secondary onPress={()=>router.push('/main/Materi')}/></View>;
  return <>{children}</>;
}

export function RouteButton({title,href,secondary=true}:{title:string;href:Href;secondary?:boolean}) {const router=useRouter();return <Button title={title} secondary={secondary} onPress={()=>router.push(href)}/>;}

export function RemoteImage({uri,label,headers}:{uri:string;label:string;headers?:Record<string,string>}) {
  const [error,setError]=useState(false); const [aspect,setAspect]=useState(4/3);
  if (!uri) return <Notice message="Alamat gambar tidak tersedia."/>;
  if (error) return <Notice error message="Gambar gagal dimuat." retry={()=>setError(false)}/>;
  return <Image accessibilityLabel={label} source={{uri,headers}} resizeMode="contain" onLoad={event=>{const {width,height}=event.nativeEvent.source;if(width&&height)setAspect(width/height);}} onError={()=>setError(true)} style={{width:'100%',aspectRatio:aspect,backgroundColor:colors.white,borderRadius:8}}/>;
}
