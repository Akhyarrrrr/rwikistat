const assert = require('node:assert/strict');
const { execFile } = require('node:child_process');
const { promisify } = require('node:util');
const { createHash } = require('node:crypto');
const path = require('node:path');
const { auth, firestore, bucket } = require('../backend/src/firebase');
const exec = promisify(execFile);
const root = path.resolve(__dirname,'..');
async function snapshot() {
  const documents=[];
  async function readCollection(collection) {
    for (const ref of await collection.listDocuments()) {
      const doc=await ref.get();
      if (doc.exists) documents.push({ path:ref.path,data:doc.data() });
      for (const child of await ref.listCollections()) await readCollection(child);
    }
  }
  for (const collection of await firestore.listCollections()) await readCollection(collection);
  const files=[];
  for (const file of (await bucket.getFiles())[0]) {
    const bytes=(await file.download())[0];
    files.push({ path:file.name,size:bytes.length,hash:createHash('sha256').update(bytes).digest('hex') });
  }
  const users=[];
  let pageToken;
  do {
    const page=await auth.listUsers(1000,pageToken);
    users.push(...page.users.map(user=>({ uid:user.uid,email:user.email,disabled:user.disabled,claims:user.customClaims || {} })));
    pageToken=page.pageToken;
  }while(pageToken);
  return { documents:documents.sort((a,b)=>a.path.localeCompare(b.path)),files:files.sort((a,b)=>a.path.localeCompare(b.path)),users:users.sort((a,b)=>a.uid.localeCompare(b.uid)) };
}
async function compose(...args) {
  return exec('docker',['compose',...args],{ cwd:root,windowsHide:true,timeout:90000 });
}
async function ready() {
  const started=Date.now();
  while(Date.now()-started<90000) {
    try {
      const response=await fetch('http://127.0.0.1:4400/emulators',{ signal:AbortSignal.timeout(2000) });
      const services=await response.json();
      if(response.ok && ['auth','firestore','storage'].every(name=>services[name])) {
        const ping=await fetch('http://127.0.0.1:9099/',{ signal:AbortSignal.timeout(2000) });
        if(ping.ok)return;
      }
    }catch{}
    await new Promise(resolve=>setTimeout(resolve,500));
  }
  throw Error('Emulator belum siap setelah restart.');
}
(async()=>{
  const before=await snapshot();
  console.log(`Before: ${before.users.length} users, ${before.documents.length} documents, ${before.files.length} files.`);
  try { await compose('stop','firebase'); }finally{ await compose('up','-d','firebase'); }
  await ready();
  const after=await snapshot();
  assert.deepEqual(after,before,'Accounts, documents and file hashes survive normal emulator restart');
  const login=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key',{
    method:'POST',headers:{ 'content-type':'application/json' },body:JSON.stringify({ email:'0000000000002@example.com',password:'LocalDemo123!',returnSecureToken:true }),signal:AbortSignal.timeout(10000),
  });
  assert.equal(login.status,200,'saved dummy password still signs in');
  const { idToken }=await login.json();
  const modules=await fetch('http://127.0.0.1:8080/api/modul',{ headers:{ authorization:`Bearer ${idToken}` },signal:AbortSignal.timeout(15000) });
  assert.equal(modules.status,200,'running API reconnects after emulator restart');
  assert.equal((await modules.json()).length,10);
  console.log('PASS: exact data/media persistence, dummy login and API reconnection.');
})().catch(error=>{ console.error(error.message);process.exitCode=1; }).finally(()=>firestore.terminate());
