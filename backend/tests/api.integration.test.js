const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { PNG } = require('pngjs');
process.env.GEMINI_API_KEY = '';
const { createApp } = require('../src/app');
const { auth,firestore,bucket,admin } = require('../src/firebase');
const { seed,accounts,password,createMissingDoc,ensureSeedAccount } = require('../seed/local');

// Unit runs stay available while Docker is stopped. This npm script is the
// explicit real-emulator gate; it fails if any emulator cannot be contacted.
const enabled = process.env.npm_lifecycle_event === 'test:integration' || process.env.RUN_INTEGRATION === '1';
test('real Firebase emulator API integration', { skip:enabled ? false : 'Run npm run test:integration with local emulators running.',timeout:300000 }, async t => {
  for (const name of ['FIREBASE_AUTH_EMULATOR_HOST','FIRESTORE_EMULATOR_HOST','FIREBASE_STORAGE_EMULATOR_HOST']) {
    await fetch(`http://${process.env[name]}`,{ signal:AbortSignal.timeout(3000) });
  }
  const server = createApp({ compiler:false }).listen(0,'127.0.0.1');
  await once(server,'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  const resources = { users:[],forums:[],history:[],modules:[],chats:[] };
  t.after(async () => {
    for (const id of resources.forums) {
      const ref=firestore.collection('forum').doc(id), doc=await ref.get();
      for (const object of doc.data()?.imageObjects || []) await bucket.file(object).delete({ ignoreNotFound:true });
      await firestore.recursiveDelete(ref);
    }
    for (const id of resources.history) {
      const ref=firestore.collection('image').doc(id),doc=await ref.get();
      if (doc.data()?.objectPath) await bucket.file(doc.data().objectPath).delete({ ignoreNotFound:true });
      await ref.delete();
    }
    for (const id of resources.modules) {
      const ref=firestore.collection('modul').doc(id),doc=await ref.get();
      if (doc.data()?.pdfObject) await bucket.file(doc.data().pdfObject).delete({ ignoreNotFound:true });
      await ref.delete();
    }
    for (const id of resources.chats) await firestore.collection('chats').doc(id).delete();
    for (const uid of resources.users) { await auth.deleteUser(uid).catch(()=>{}); await firestore.collection('users').doc(uid).delete(); }
    server.close(); server.closeAllConnections();
    await firestore.terminate();
  });
  async function request(route,token,body,method='GET') {
    const headers={}; if(token) headers.authorization=`Bearer ${token}`;
    if(body && !(body instanceof FormData)) headers['content-type']='application/json';
    return fetch(`${base}${route}`,{ method,headers,body:body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,signal:AbortSignal.timeout(45000) }).catch(error=>{ throw new Error(`${method} ${route}: ${error.message}`,{ cause:error }); });
  }
  async function login(nim,pass=password) {
    const response=await fetch(`http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=local-demo-key`,{ method:'POST',headers:{ 'content-type':'application/json' },body:JSON.stringify({ email:`${nim}@example.com`,password:pass,returnSecureToken:true }),signal:AbortSignal.timeout(10000) });
    assert.equal(response.status,200,'Firebase email/password sign in');
    return (await response.json()).idToken;
  }
  const initialSeed=await seed();
  assert.equal((await firestore.collection('modul').get()).docs.filter(doc=>doc.id.startsWith('chapter-')).length,10);
  const adminToken=await login(accounts[0].nim);
  const suffix=String(Date.now()).slice(-10), nim=`888${suffix}`;
  const created=await request('/api/user',adminToken,{ nim,nama:'Integration owner',password:'Integration123!' },'POST');
  assert.equal(created.status,201);
  const owner=(await created.json()).uid; resources.users.push(owner);
  const ownerToken=await login(nim,'Integration123!');
  const second=await auth.createUser({ email:`889${suffix}@example.com`,password:'Integration123!',displayName:'Integration other' }); resources.users.push(second.uid);
  const otherToken=await login(`889${suffix}`,'Integration123!');
  await request('/api/auth/me',otherToken,{},'POST');

  await t.test('ID tokens required, profile role comes from claim, admin session survives creating another account',async () => {
    assert.equal((await request('/api/modul')).status,401);
    assert.equal((await request('/api/modul','invalid')).status,401);
    assert.equal((await request('/api/modul',await auth.createCustomToken(owner))).status,401);
    const profile=await (await request('/api/auth/me',adminToken,{},'POST')).json();
    assert.equal(profile.uid,'demo-admin'); assert.equal(profile.role,'admin');
    assert.equal((await request('/api/user',ownerToken)).status,403);
    assert.equal((await request('/api/user',ownerToken,{ nim:'8880000000000',nama:'No',password:'Integration123!' },'POST')).status,403);
    assert.equal((await request('/api/user',adminToken)).status,200);
    assert.equal((await request(`/api/user/${owner}`,ownerToken,{},'POST')).status,403);
    assert.equal((await request(`/api/user/${owner}`,adminToken,{},'POST')).status,200);
    assert.equal((await (await request(`/api/user/${owner}`,ownerToken)).json()).verified,true);
  });
  await t.test('seed repeats preserve modified modules, account profiles, counters, and storage bytes',async () => {
    const module=firestore.collection('modul').doc('chapter-01'),before=(await module.get()).data();
    const [storedBefore]=await bucket.file(before.pdfObject).download();
    const beforeProfile=(await firestore.collection('users').doc('demo-member-1').get()).data();
    await module.update({ judulModul:'Integration preservation marker' });
    try {
      const repeated=await seed(); assert.equal(repeated.modulesCreated,0); assert.equal(repeated.modulesPreserved,10);
      assert.equal(repeated.accountsCreated,0); assert.equal(repeated.forumCreated,false); assert.equal(repeated.commentCreated,false);
      assert.equal((await module.get()).data().judulModul,'Integration preservation marker');
      assert.equal((await firestore.collection('users').doc('demo-member-1').get()).data().score,beforeProfile.score);
      const [storedAfter]=await bucket.file(before.pdfObject).download(); assert.deepEqual(storedAfter,storedBefore);
    } finally { await module.update({ judulModul:before.judulModul }); }
    assert.ok(initialSeed);
  });
  await t.test('concurrent seed creation tolerates only expected conflicts and preserves edits',async () => {
    const fixture={ uid:`seed-race-${suffix}`,nim:`887${suffix}`,displayName:'Seed race fixture',role:'admin' };
    resources.users.push(fixture.uid);
    const creations=await Promise.all(Array.from({ length:4 },()=>ensureSeedAccount(fixture)));
    assert.equal(creations.filter(Boolean).length,1);
    assert.equal((await auth.getUser(fixture.uid)).customClaims.admin,true);
    const ref=firestore.collection('users').doc(fixture.uid);
    const profiles=await Promise.all(Array.from({ length:4 },(_,index)=>createMissingDoc(ref,{ score:17,marker:`winner-${index}` })));
    assert.equal(profiles.filter(Boolean).length,1);
    const profile=(await ref.get()).data();
    await ref.update({ score:23 });
    assert.equal(await createMissingDoc(ref,{ score:0 }),false);
    assert.deepEqual((await ref.get()).data(),{ ...profile,score:23 });
    const conflicting={ ...fixture,uid:`seed-conflict-${suffix}` };
    await assert.rejects(ensureSeedAccount(conflicting),{ code:'auth/email-already-exists' });
    const before=(await firestore.collection('users').doc('demo-member-1').get()).data().score;
    const runs=await Promise.all([seed(),seed(),seed()]);
    assert.ok(runs.every(run=>run.accountsCreated===0&&run.modulesCreated===0&&!run.forumCreated&&!run.commentCreated));
    assert.equal((await firestore.collection('users').doc('demo-member-1').get()).data().score,before);
  });
  let forumId;
  const png=PNG.sync.write(new PNG({ width:2,height:2 }));
  await t.test('forum upload validates bytes and server derives owner from token',async () => {
    const invalid=new FormData(); invalid.set('title','Invalid'); invalid.set('topics','Invalid file'); invalid.set('images',new Blob(['not png'],{ type:'image/png' }),'evil.png');
    assert.equal((await request('/api/forum',ownerToken,invalid,'POST')).status,400);
    const form=new FormData(); form.set('title','Integration post');form.set('topics','R test');form.set('uid',second.uid);form.set('images',new Blob([png],{ type:'image/png' }),'plot.png');
    const response=await request('/api/forum',ownerToken,form,'POST'); assert.equal(response.status,201);
    forumId=(await response.json()).id;resources.forums.push(forumId);
    const envelope=await (await request(`/api/forum/${forumId}`,ownerToken)).json();
    assert.equal(envelope.data.uid,owner); assert.equal(envelope.user.displayName,'Integration owner'); assert.equal(envelope.commentsCount,0);
    assert.equal((await firestore.collection('users').doc(owner).get()).data().score,0);
    const media=await fetch(envelope.data.images[0]);assert.equal(media.status,200);assert.deepEqual(Buffer.from(await media.arrayBuffer()),png);
    assert.equal((await request(`/api/forum/${forumId}`,otherToken,undefined,'DELETE')).status,403);
  });
  await t.test('like/bookmark and comment counters are identity-safe while legacy score stays unchanged',async () => {
    const likes=await Promise.all(Array.from({ length:5 },()=>request(`/api/forum/like/${forumId}`,otherToken,{ uid:owner },'POST')));
    assert.ok(likes.every(response=>response.status===200));
    let doc=(await firestore.collection('forum').doc(forumId).get()).data();assert.equal(doc.likes,1);assert.deepEqual(doc.likedBy,[second.uid]);
    assert.equal((await (await request(`/api/forum/like/${forumId}/is-liked`,otherToken)).json()).isLiked,true);
    await request(`/api/forum/bookmark/${forumId}`,otherToken,{},'POST');
    const bookmarks=await (await request(`/api/forum/bookmarks/${second.uid}`,otherToken)).json();assert.equal(bookmarks.totalBookmarks,1);assert.equal(bookmarks.bookmarks[0].id,forumId);
    assert.equal((await request(`/api/forum/bookmarks/${second.uid}`,ownerToken)).status,403);
    const comments=await Promise.all(Array.from({ length:3 },(_,index)=>request(`/api/forum/${forumId}/comments`,otherToken,{ text:`Comment ${index}`,uid:owner },'POST')));
    assert.ok(comments.every(response=>response.status===201));
    doc=(await firestore.collection('forum').doc(forumId).get()).data();assert.equal(doc.commentsCount,3);
    assert.equal((await firestore.collection('users').doc(second.uid).get()).data().score,0);
    const list=await (await request(`/api/forum/${forumId}/comments`,ownerToken)).json();assert.equal(list.length,3);assert.ok(list.every(comment=>comment.data.uid===second.uid));assert.ok(list[0].data.createdAt._seconds);
    const page=await (await request('/api/forum/page?page=1',ownerToken)).json();assert.ok(Array.isArray(page.forumData));assert.equal(page.currentPage,1);
    const filtered=await (await request('/api/forum?query=Integration%20post&sort=mostLiked&limit=1',ownerToken)).json();assert.equal(filtered.totalPosts,1);assert.equal(filtered.forumData[0].id,forumId);
    assert.equal((await request('/api/forum?sort=unsupported',ownerToken)).status,400);
  });
  await t.test('history owns uploads, duplicate names, authenticated download and deletion',async () => {
    const malformed=await request('/api/history',ownerToken,{ fileName:'bad',image:'bm90IGEgcG5n' },'POST');assert.equal(malformed.status,400);
    const response=await request('/api/history/mobile',ownerToken,{ fileName:`Integration ${suffix}`,image:png.toString('base64'),uid:second.uid },'POST');assert.equal(response.status,201);
    const saved=await response.json();resources.history.push(saved.id);
    assert.equal((await request(`/api/history/${owner}`,otherToken)).status,403);
    assert.equal((await request(`/api/history/download/${saved.id}`,otherToken)).status,403);
    assert.equal((await fetch(saved.url)).status,401);
    assert.equal((await request(`/files/history/${owner}/${saved.id}.png`)).status,401);
    assert.equal((await request(`/files/history/${owner}/${saved.id}.png`,otherToken)).status,403);
    const download=await request(`/api/history/download/${saved.id}`,ownerToken);assert.deepEqual(Buffer.from(await download.arrayBuffer()),png);
    const list=await (await request(`/api/history/${owner}`,ownerToken)).json();assert.equal(list[0].id,saved.id);assert.equal(list[0].data.uid,owner);
    assert.equal((await request('/api/history',ownerToken,{ fileName:`Integration ${suffix}`,image:png.toString('base64') },'POST')).status,409);
    assert.equal((await request(`/api/history/delete/${saved.id}`,otherToken,undefined,'DELETE')).status,403);
    assert.equal((await request(`/api/history/delete/${saved.id}`,ownerToken,undefined,'DELETE')).status,200);
    assert.equal((await firestore.collection('image').doc(saved.id).get()).exists,false);
    assert.equal((await bucket.file(`history/${owner}/${saved.id}.png`).exists())[0],false);
    assert.equal((await request(`/api/history/download/${saved.id}`,ownerToken)).status,404);
  });
  await t.test('forum search and all sorting options operate across pages before slicing',async () => {
    const batch=firestore.batch(), ids=[];
    for (let index=0;index<7;index++) {
      const ref=firestore.collection('forum').doc();ids.push(ref.id);resources.forums.push(ref.id);
      batch.create(ref,{ title:`Pagination fixture ${index===0 ? 'needle' : index}`,topics:'Fixture only',uid:owner,createdAt:admin.firestore.Timestamp.fromMillis(1000+index),likes:index,likedBy:[],bookmarks:Array.from({ length:index },(_,item)=>`fixture-bookmark-${item}`),imageObjects:[],commentsCount:0 });
    }
    await batch.commit();
    const secondPage=await (await request('/api/forum?query=Pagination%20fixture&sort=mostLiked&limit=2&page=2',ownerToken)).json();
    assert.equal(secondPage.totalPosts,7);assert.equal(secondPage.totalPages,4);assert.deepEqual(secondPage.forumData.map(item=>item.data.likes),[4,3]);
    const needle=await (await request('/api/forum?query=needle&sort=newest&limit=1',ownerToken)).json();assert.equal(needle.totalPosts,1);assert.equal(needle.forumData[0].id,ids[0]);
    const oldest=await (await request('/api/forum?query=Pagination%20fixture&sort=oldest&limit=1',ownerToken)).json();assert.equal(oldest.forumData[0].id,ids[0]);
    const bookmarked=await (await request('/api/forum?query=Pagination%20fixture&sort=mostBookmarked&limit=1',ownerToken)).json();assert.equal(bookmarked.forumData[0].id,ids[6]);
  });
  await t.test('module admin upload and fresh PDF proxy preserve consumer envelopes',async () => {
    const fs=require('node:fs/promises'),path=require('node:path');
    const pdf=await fs.readFile(path.join(__dirname,'..','data','pdf','BAB 1.pdf'));
    const form=new FormData();form.set('namaModul','Integration');form.set('judulModul','Integration module');form.set('pdfFile',new Blob([pdf],{ type:'application/pdf' }),'chapter.pdf');
    assert.equal((await request('/api/modul',ownerToken,form,'POST')).status,403,'Member PDF creation forbidden');
    const invalid=new FormData();invalid.set('namaModul','Fake');invalid.set('judulModul','Fake');invalid.set('pdfFile',new Blob(['%PDF-1.7\n%%EOF'],{ type:'application/pdf' }),'fake.pdf');
    assert.equal((await request('/api/modul',adminToken,invalid,'POST')).status,400,'Structurally invalid PDF rejected');
    const response=await request('/api/modul',adminToken,form,'POST');assert.equal(response.status,201);const id=(await response.json()).id;resources.modules.push(id);
    const envelope=await (await request(`/api/modul/${id}`,ownerToken)).json();assert.equal(envelope.data.namaModul,'Integration');
    const served=await fetch(envelope.data.pdfPath);assert.equal(served.status,200);assert.deepEqual(Buffer.from(await served.arrayBuffer()),pdf);
    assert.equal((await request(`/api/modul/${id}`,ownerToken,undefined,'DELETE')).status,403);
  });
  await t.test('chat ownership and missing AI config cannot call a paid provider',async () => {
    const ref=await firestore.collection('chats').add({ userId:owner,message:'Dummy',response:'Dummy response',timestamp:admin.firestore.Timestamp.now() });resources.chats.push(ref.id);
    assert.equal((await request(`/api/chatbot/chats/${owner}`,otherToken)).status,403);
    const chats=await (await request(`/api/chatbot/chats/${owner}`,ownerToken)).json();assert.equal(chats[0].message,'Dummy');assert.ok(chats[0].timestamp._seconds);
    assert.equal((await request(`/api/chatbot/responses/${ref.id}`,otherToken)).status,403);
    assert.equal((await request(`/api/chatbot/chats/${owner}`,otherToken,undefined,'DELETE')).status,403);
    const key=process.env.GEMINI_API_KEY;delete process.env.GEMINI_API_KEY;
    try { assert.equal((await request('/api/chatbot/chat',ownerToken,{ userMessage:'No network request',userId:second.uid },'POST')).status,503); } finally { if(key!==undefined)process.env.GEMINI_API_KEY=key; }
    assert.equal((await request(`/api/chatbot/chats/${owner}`,ownerToken,undefined,'DELETE')).status,200);
    assert.equal((await (await request(`/api/chatbot/chats/${owner}`,ownerToken)).json()).length,0);
  });
  await t.test('deleted users cannot use existing ID tokens and forum user fallback is safe',async () => {
    await auth.deleteUser(second.uid);await firestore.collection('users').doc(second.uid).delete();
    assert.equal((await request('/api/modul',otherToken)).status,401);
    const comments=await (await request(`/api/forum/${forumId}/comments`,ownerToken)).json();assert.ok(comments.every(comment=>comment.user.displayName==='Pengguna dihapus'));
    assert.equal((await request(`/api/user/${owner}`,ownerToken,undefined,'DELETE')).status,403);
    assert.equal((await request('/api/user/demo-admin',adminToken,undefined,'DELETE')).status,400);
    assert.equal((await request(`/api/user/${owner}`,adminToken,undefined,'DELETE')).status,200);
    assert.equal((await request('/api/modul',ownerToken)).status,401);
  });
});
