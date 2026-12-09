import React,{useCallback,useEffect,useRef,useState} from 'react';
import {AppState,ScrollView,Text,View} from 'react-native';
import {useFocusEffect} from 'expo-router';
import {WebView} from 'react-native-webview';
import * as Clipboard from 'expo-clipboard';
import {useAuth} from '@/context/authContext';
import {apiFetch,jsonRequest,mediaUrl} from '@/lib/api';
import {createCompilerSession} from '@/lib/compilerSession';
import {downloadImage} from '@/lib/download';
import {draftKey,inputText,practiceInputs,type Practice,type PracticeResult,type HelpContext} from '@/lib/learning';
import {useDraft} from '@/lib/useDraft';
import ContextualHelp from './ContextualHelp';
import {AccountGate,Button,Field,Loading,Notice,RemoteImage,colors,s} from './ui';

export default function PracticePanel({practice,scope='compiler',revision=1,context={}}:{practice:Practice;scope?:string;revision?:number;context?:HelpContext}){
  const {user}=useAuth();
  return <AccountGate action="Masuk untuk menjalankan R di server dan menyimpan grafik."><PracticeForm key={`${user?.uid}:${scope}:${revision}:${practice.kind}`} practice={practice} scope={scope} revision={revision} context={context}/></AccountGate>;
}

function PracticeForm({practice,scope,revision,context}:{practice:Practice;scope:string;revision:number;context:HelpContext}){
  const {user}=useAuth();const fields=practice.fields||[];
  const draft=useDraft(draftKey(user?.uid,`${scope}:${practice.kind}`,revision),{inputs:inputText(practice.defaultInputs),code:practice.starterCode||'',codeMode:practice.kind==='code'});
  const [result,setResult]=useState<PracticeResult|null>(null);const [error,setError]=useState('');const [notice,setNotice]=useState('');const [busy,setBusy]=useState(false);const [saving,setSaving]=useState(false);const [downloading,setDownloading]=useState(false);const [fileName,setFileName]=useState('');const [plotIndex,setPlotIndex]=useState(0);const [webError,setWebError]=useState('');const [webKey,setWebKey]=useState(0);
  const busyRef=useRef(false);const savingRef=useRef(false);const focused=useRef(false);const mounted=useRef(true);
  useEffect(()=>{mounted.current=true;return()=>{mounted.current=false;};},[]);
  const [session]=useState(()=>createCompilerSession(id=>apiFetch(`/api/compiler/sessions/${encodeURIComponent(id)}`,{method:'DELETE'})));
  const close=useCallback(async()=>{await session.close();setResult(null);setWebError('');},[session]);
  useFocusEffect(useCallback(()=>{focused.current=true;session.activate();return()=>{focused.current=false;setResult(null);void session.dispose().catch(()=>{});};},[session]));
  useEffect(()=>{
    const subscription=AppState.addEventListener('change',state=>{if(state!=='active')void close().then(()=>{if(focused.current)setNotice('Sesi R ditutup saat aplikasi berada di latar. Jalankan kembali untuk melihat hasil.');}).catch(()=>{if(focused.current)setError('Sesi belum dapat ditutup. Server akan membersihkannya setelah kedaluwarsa.');});});
    return()=>subscription.remove();
  },[close]);
  useEffect(()=>{if(!result?.sessionId)return;const timeout=setTimeout(()=>{void close().then(()=>setNotice('Sesi hasil kedaluwarsa setelah 15 menit. Jalankan kembali.')).catch(()=>setError('Sesi kedaluwarsa. Jalankan ulang setelah menutup hasil.'));},15*60*1000);return()=>clearTimeout(timeout);},[result?.sessionId,close]);
  const run=async()=>{
    if(busyRef.current||savingRef.current)return;busyRef.current=true;setBusy(true);setError('');setNotice('');setWebError('');
    let ticket:number|undefined;
    try{
      const body=draft.value.codeMode||!fields.length?{kind:'code',code:draft.value.code}:{kind:practice.kind,inputs:practiceInputs(fields,draft.value.inputs)};
      ticket=await session.begin();if(!session.isCurrent(ticket))return;setResult(null);
      const value=await jsonRequest<PracticeResult>('/api/practice/run',body);
      if(await session.accept(ticket,value.sessionId)){setResult(value);setPlotIndex(0);}
    }catch(failure){if(focused.current&&(ticket===undefined||session.isCurrent(ticket)))setError(failure instanceof Error?failure.message:'Praktik gagal. Coba lagi.');}
    finally{busyRef.current=false;if(mounted.current)setBusy(false);}
  };
  const save=async()=>{
    if(!result?.sessionId||savingRef.current||busyRef.current)return;
    if(!fileName.trim()){setError('Isi nama grafik sebelum menyimpan.');return;}
    savingRef.current=true;setSaving(true);setError('');
    try{await jsonRequest('/api/history',{sessionId:result.sessionId,fileName:fileName.trim(),plotIndex});setNotice('Grafik tersimpan. Buka Riwayat grafik di tab Akun untuk melihatnya di perangkat lain.');}
    catch(failure){setError(failure instanceof Error?failure.message:'Grafik belum tersimpan.');}finally{savingRef.current=false;setSaving(false);}
  };
  const download=async()=>{if(!result?.plots[plotIndex]||downloading)return;setDownloading(true);try{await downloadImage(result.plots[plotIndex].url,fileName||'grafik');setNotice('Grafik diunduh. Gunakan pilihan Simpan ke File pada lembar berbagi iPhone.');}catch(failure){setError(failure instanceof Error?failure.message:'Unduhan gagal.');}finally{setDownloading(false);}};
  if(!draft.ready)return <Loading label="Memuat draft praktik…"/>;
  const codeMode=draft.value.codeMode||!fields.length;
  return <View style={{gap:16}}><Text style={s.heading}>{practice.title||'Praktik R'}</Text>{practice.description&&<Text style={s.body}>{practice.description}</Text>}<Notice error message={draft.storageError}/>{practice.kind!=='code'&&fields.length>0&&<Button title={codeMode?'Gunakan parameter terpandu':'Edit kode R (opsional)'} secondary disabled={busy||saving} onPress={()=>draft.setValue(value=>({...value,codeMode:!codeMode}))}/>}{codeMode?<Field label="Kode R" multiline autoCapitalize="none" autoCorrect={false} value={draft.value.code} maxLength={100000} onChangeText={code=>draft.setValue(value=>({...value,code}))} editable={!busy&&!saving} style={[s.code,{minHeight:220}]} help="Konsol, tabel, grafik, dan Shiny dikumpulkan dari satu eksekusi."/>:fields.map(field=><View key={field.name} style={{gap:7}}>{field.type==='select'?<><Text style={s.label}>{field.label}</Text><View style={s.row}>{field.options?.map(option=><Button key={option.value} title={`${draft.value.inputs[field.name]===option.value?'✓ ':''}${option.label}`} secondary={draft.value.inputs[field.name]!==option.value} disabled={busy||saving} onPress={()=>draft.setValue(value=>({...value,inputs:{...value.inputs,[field.name]:option.value}}))}/>)}</View>{field.help&&<Text style={s.small}>{field.help}</Text>}</>:<Field label={field.label} help={field.help||(field.type==='numbers'?'Pisahkan angka dengan koma, spasi, atau baris baru. Desimal memakai titik.':undefined)} multiline={field.type==='numbers'} value={draft.value.inputs[field.name]||''} keyboardType={field.type==='number'?'numbers-and-punctuation':'default'} onChangeText={text=>draft.setValue(value=>({...value,inputs:{...value.inputs,[field.name]:text}}))} editable={!busy&&!saving}/>}</View>)}<Button title={busy?'Menjalankan R…':'Jalankan R'} busy={busy} disabled={saving||(!fields.length&&!draft.value.code.trim())} onPress={()=>void run()}/><Notice error message={error}/><Notice message={notice}/>{result&&<View style={{gap:18,borderTopWidth:1,borderTopColor:colors.line,paddingTop:22}}><Text style={s.heading}>Hasil praktik</Text>{!!result.console&&<View style={s.card}><Text style={s.label}>Konsol</Text><ScrollView horizontal><Text selectable style={s.code}>{result.console}</Text></ScrollView><Button title="Salin konsol" secondary onPress={()=>void Clipboard.setStringAsync(result.console).then(()=>setNotice('Konsol disalin.')).catch(()=>setError('Konsol gagal disalin.'))}/></View>}{result.tables?.map((table,index)=><View key={`${table.title}-${index}`} style={{gap:10}}><Text style={s.label}>{table.title}</Text><ScrollView horizontal><View style={{borderWidth:1,borderColor:colors.line,borderRadius:6}}><View style={{flexDirection:'row',backgroundColor:colors.soft}}>{table.columns.map((column,columnIndex)=><Text key={columnIndex} style={[s.label,{width:140,padding:10}]}>{column}</Text>)}</View>{table.rows.map((row,rowIndex)=><View key={rowIndex} style={{flexDirection:'row',backgroundColor:colors.white,borderTopWidth:1,borderTopColor:colors.line}}>{row.map((value,columnIndex)=><Text selectable key={columnIndex} style={[s.body,{width:140,padding:10}]}>{String(value??'—')}</Text>)}</View>)}</View></ScrollView></View>)}{result.plots?.map((plot,index)=><View key={plot.url} style={{gap:8}}><Text style={s.label}>Grafik {index+1}</Text><RemoteImage uri={mediaUrl(plot.url)} label={`Grafik R ${index+1}`}/></View>)}{!!result.interactiveUrl&&<View style={{gap:10}}><Text style={s.label}>Hasil interaktif Shiny</Text><Text style={s.small}>Geser di dalam grafik untuk berinteraksi. Sesi ditutup ketika halaman ditinggalkan.</Text><Notice error message={webError} retry={()=>{setWebError('');setWebKey(value=>value+1);}}/>{!webError&&<WebView key={webKey} source={{uri:mediaUrl(result.interactiveUrl)}} style={{height:480,backgroundColor:colors.white}} originWhitelist={['http://*']} onShouldStartLoadWithRequest={request=>!!mediaUrl(request.url)||request.url==='about:blank'} startInLoadingState renderLoading={()=><Loading label="Memuat Shiny…"/>} onError={()=>setWebError('Hasil interaktif gagal terhubung. Coba lagi atau jalankan ulang R.')} onHttpError={()=>setWebError('Sesi interaktif tidak tersedia. Jalankan R kembali.')}/>}</View>}{result.plots?.length>0&&<View style={s.card}><Text style={s.heading}>Simpan hasil</Text>{result.plots.length>1&&<View style={s.row}>{result.plots.map((_plot,index)=><Button key={index} title={`${plotIndex===index?'✓ ':''}Grafik ${index+1}`} secondary={plotIndex!==index} disabled={saving||downloading} onPress={()=>setPlotIndex(index)}/>)}</View>}<Field label="Nama grafik" value={fileName} onChangeText={setFileName} maxLength={100} editable={!saving&&!downloading}/><Button title="Simpan ke riwayat akun" busy={saving} disabled={busy||downloading} onPress={()=>void save()}/><Button title="Unduh / bagikan grafik" secondary busy={downloading} disabled={busy||saving} onPress={()=>void download()}/></View>}<Button title="Tutup hasil dan sesi R" secondary disabled={busy||saving||downloading} onPress={()=>void close().catch(failure=>setError(failure.message))}/>{result.code&&<Button title="Salin kode yang dijalankan" secondary onPress={()=>void Clipboard.setStringAsync(result.code).then(()=>setNotice('Kode disalin.')).catch(()=>setError('Kode gagal disalin.'))}/>}</View>}<ContextualHelp {...context} code={codeMode?draft.value.code:result?.code||practice.starterCode} error={error}/></View>;
}
