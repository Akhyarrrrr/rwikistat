export function createCompilerSession(removeSession:(id:string)=>Promise<unknown>){
  let sessionId='';let generation=0;let mounted=false;let releasing:Promise<void>|null=null;
  const isCurrent=(ticket:number)=>mounted&&generation===ticket;
  const remove=async(id:string)=>{try{await removeSession(id);}catch(error){if(![404,410].includes((error as {status?:number})?.status||0))throw error;}};
  const release=()=>{
    if(releasing)return releasing;
    const previous=sessionId;
    if(!previous)return Promise.resolve();
    releasing=remove(previous).then(()=>{if(sessionId===previous)sessionId='';}).finally(()=>{releasing=null;});
    return releasing;
  };
  return {activate(){mounted=true;},isCurrent,async begin(){const ticket=++generation;await release();return ticket;},async accept(ticket:number,id:string|null){if(!isCurrent(ticket)){if(id)await remove(id);return false;}sessionId=id||'';return true;},async close(){generation++;await release();},async dispose(){mounted=false;generation++;await release();}};
}
