import {useCallback,useRef,useState} from 'react';
import {useFocusEffect} from 'expo-router';

export function useResource<T>(load:()=>Promise<T>,enabled=true,identity?:string){
  const [record,setRecord]=useState<{load:()=>Promise<T>;identity?:string;data:T}|null>(null);const [loading,setLoading]=useState(false);const [error,setError]=useState('');const generation=useRef(0);
  const reload=useCallback(async()=>{
    const ticket=++generation.current;
    if(!enabled){setRecord(null);setError('');setLoading(false);return;}
    setLoading(true);setError('');
    try{const value=await load();if(ticket===generation.current)setRecord({load,identity,data:value});}
    catch(failure){if(ticket===generation.current)setError(failure instanceof Error?failure.message:'Data belum dapat dimuat.');}
    finally{if(ticket===generation.current)setLoading(false);}
  },[load,enabled,identity]);
  useFocusEffect(useCallback(()=>{void reload();return()=>{generation.current++;};},[reload]));
  return {data:enabled&&record?.load===load&&record.identity===identity?record.data:null,loading,error,reload};
}
