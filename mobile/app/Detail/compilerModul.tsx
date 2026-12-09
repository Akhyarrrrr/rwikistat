import React,{useCallback} from 'react';
import {useLocalSearchParams} from 'expo-router';
import {apiFetch} from '@/lib/api';
import {useAuth} from '@/context/authContext';
import {useResource} from '@/lib/useResource';
import PracticePanel from '@/components/PracticePanel';
import {AccountGate,Loading,Notice,Page} from '@/components/ui';

export default function LegacyCompiler(){
  const params=useLocalSearchParams<{code?:string;moduleId?:string;modulId?:string;title?:string}>();const {user}=useAuth();const id=params.moduleId||params.modulId;
  const source=useResource(useCallback(async()=>{if(params.code)return params.code;if(!id)return 'x <- c(10, 12, 15)\nmean(x)\nhist(x)';const data=await(await apiFetch(`/api/modul/${encodeURIComponent(id)}`)).json();return String(data.data?.codeSampel||data.data?.code||data.code||'');},[params.code,id]),!!user,user?.uid);
  return <Page title={params.title||'Praktik materi'} back><AccountGate>{source.loading&&<Loading/>}<Notice error message={source.error} retry={()=>void source.reload()}/>{source.data!==null&&<PracticePanel practice={{kind:'code',title:'Praktik kode materi',defaultInputs:{},starterCode:source.data}} scope={`legacy:${id||'code'}`}/>}</AccountGate></Page>;
}
