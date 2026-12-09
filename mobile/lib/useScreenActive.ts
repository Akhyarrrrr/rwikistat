import {useCallback,useRef} from 'react';
import {useFocusEffect} from 'expo-router';

export function useScreenActive(){
  const active=useRef(false);
  useFocusEffect(useCallback(()=>{active.current=true;return()=>{active.current=false;};},[]));
  return active;
}
