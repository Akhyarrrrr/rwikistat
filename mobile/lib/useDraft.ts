import {useCallback, useEffect, useRef, useState} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import {restoreDraft} from './learning';

export function useDraft<T>(key:string, initial:T) {
  const initialRef=useRef(initial);
  const [value,setValue]=useState<T>(initial);
  const [loadedKey,setLoadedKey]=useState('');
  const ready=loadedKey===key;
  const [storageError,setStorageError]=useState('');
  const generation=useRef(0);
  useEffect(()=>{
    const ticket=++generation.current;
    setLoadedKey(''); setValue(initialRef.current); setStorageError('');
    AsyncStorage.getItem(key).then(raw=>{
      if (ticket!==generation.current) return;
      if (raw) {
        try {setValue(restoreDraft(initialRef.current,JSON.parse(raw)));}
        catch { setStorageError('Draft lama tidak dapat dibaca. Isian baru tetap dapat digunakan.'); }
      }
    }).catch(()=>{if (ticket===generation.current) setStorageError('Draft perangkat gagal dimuat.');})
      .finally(()=>{if (ticket===generation.current) setLoadedKey(key);});
    return ()=>{generation.current++;};
  },[key]);
  useEffect(()=>{
    if (!ready) return;
    // Write each edit so closing a route cannot drop the final keystrokes.
    void AsyncStorage.setItem(key,JSON.stringify(value)).catch(()=>setStorageError('Draft belum tersimpan di perangkat. Jangan tutup halaman sebelum menyalin isian.'));
  },[key,ready,value]);
  const reset=useCallback(async()=>{try{await AsyncStorage.removeItem(key);}catch{setStorageError('Hasil terkirim, tetapi draft lama belum dapat dibersihkan pada perangkat.');}setValue(initialRef.current);},[key]);
  return {value,setValue,ready,storageError,reset};
}
