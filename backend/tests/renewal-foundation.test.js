const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createRequire } = require('node:module');
const { once } = require('node:events');
const { PNG } = require('pngjs');
const express = require('express');

function fixture() {
  const docs = new Map(), objects = new Map(), accounts = new Map(), faults = {}, logs = [];
  let serial = 0;
  function check(operation, key) { if (faults[operation]?.(key)) throw new Error(`${operation} unavailable`); }
  function doc(key) {
    return { id:key.split('/').at(-1), path:key, collection:name => collection(`${key}/${name}`),
      get:async () => ({ id:key.split('/').at(-1),exists:docs.has(key),data:() => docs.get(key) }),
      create:async data => { check('create',key); docs.set(key,data); },
      update:async data => { check('update',key); docs.set(key,{ ...docs.get(key),...data }); },
      delete:async () => { check('deleteDoc',key); docs.delete(key); } };
  }
  function collection(name) {
    const get = async (matches = () => true) => ({ docs:[...docs.entries()].filter(([key,data]) => key.startsWith(`${name}/`) && !key.slice(name.length + 1).includes('/') && matches(data)).map(([key,data]) => ({ id:key.split('/').at(-1),data:() => data })) });
    return { path:name,doc:id => doc(`${name}/${id || `fixture-${++serial}`}`),get:() => get(),where:(field,operation,value) => ({ get:() => get(data => operation === 'array-contains' ? (data[field] || []).includes(value) : data[field] === value) }) };
  }
  const firebase = {
    firestore:{ collection, runTransaction:async fn => {
      const writes = [];
      const result = await fn({ get:ref => ref.get(),create:(ref,data) => writes.push(() => ref.create(data)),update:(ref,data) => writes.push(() => ref.update(data)) });
      for (const write of writes) await write(); return result;
    }, recursiveDelete:async ref => { if (ref.delete) await ref.delete(); check('deleteComments',ref.path); for (const key of docs.keys()) if (key.startsWith(`${ref.path}/`)) docs.delete(key); } },
    auth:{ createUser:async data => { const account = { ...data,uid:`account-${++serial}` }; accounts.set(account.uid,account); return account; },getUser:async uid => accounts.get(uid),deleteUser:async uid => { check('deleteAuth',uid); accounts.delete(uid); } },
    bucket:{ file:name => ({ save:async buffer => { objects.set(name,buffer); check('save',name); },delete:async () => { check('deleteObject',name); objects.delete(name); } }) },
    admin:{ firestore:{ Timestamp:{ now:() => 123 },FieldValue:{ increment:value => value } } },
  };
  const cache = new Map();
  function load(name) {
    if (cache.has(name)) return cache.get(name);
    const filename = path.join(__dirname,'..','src',`${name}.js`), module = { exports:{} }, localRequire = createRequire(filename);
    const context = { module,exports:module.exports,__dirname:path.dirname(filename),Buffer,URL,console:{ ...console,error:(...args) => logs.push(args) },require:request => request === './firebase' ? firebase : request.startsWith('./') ? load(request.slice(2)) : localRequire(request) };
    vm.runInNewContext(fs.readFileSync(filename,'utf8'),context,{ filename }); cache.set(name,module.exports); return module.exports;
  }
  accounts.set('owner', { uid:'owner',email:'owner@example.org',displayName:'Owner' });
  docs.set('users/owner', { uid:'owner',displayName:'Owner',email:'owner@example.org',role:'member',score:0 });
  return { docs,objects,accounts,faults,logs,load };
}
async function api(t, fixture, name, uid = 'owner', admin = true) {
  const app = express(); app.use(express.json()); app.use((req,res,next) => { req.user = { uid,admin }; next(); });
  const register = { forum:'registerForum',modules:'registerModules',history:'registerHistory' }[name]; fixture.load(name)[register](app);
  app.use((error,req,res,next) => res.status(error.status || 500).json({ error:'Request failed' }));
  const server = app.listen(0,'127.0.0.1'); await once(server,'listening');
  t.after(() => { server.close(); server.closeAllConnections(); });
  return (route,body,method = 'POST') => fetch(`http://127.0.0.1:${server.address().port}/api/${route}`,{ method,body:body instanceof FormData ? body : body ? JSON.stringify(body) : undefined,headers:body && !(body instanceof FormData) ? { 'content-type':'application/json' } : {} });
}

test('registration validates before Auth writes and compensates a failed profile create', async () => {
  const state = fixture(), { registerAccount } = state.load('users');
  assert.equal(typeof registerAccount, 'function');
  const response = { status() { return this; },json() {} };
  await assert.rejects(registerAccount({ body:{ name:'A',email:'valid@example.org',password:'Registration123!' } },response),error => error.status === 400);
  assert.equal(state.accounts.size,1);
  state.faults.create = key => key.startsWith('users/account-');
  await assert.rejects(registerAccount({ body:{ name:'Student',email:'student@example.org',password:'Registration123!' } },response), /create unavailable/);
  assert.equal(state.accounts.size,1); assert.equal(state.docs.size,1);
});

test('failed registration compensation reports the orphan UID without logging account secrets', async () => {
  const state = fixture(), { registerAccount } = state.load('users');
  state.faults.create = key => key.startsWith('users/account-'); state.faults.deleteAuth = () => true;
  const response = { status() { return this; },json() { assert.fail('Failed registration must not return an account.'); } };
  await assert.rejects(registerAccount({ body:{ name:'Student',email:'student@example.org',password:'Registration123!' } },response), error => error.name === 'AggregateError');
  assert.equal(state.accounts.size,2);
  const diagnostic = JSON.stringify(state.logs);
  assert.match(diagnostic,/account-1/); assert.doesNotMatch(diagnostic,/student@example\.org|Registration123!/);
});

test('history create removes partial uploads and saved objects before rolling back failed metadata writes', async t => {
  for (const operation of ['save','update']) {
    const state = fixture(), request = await api(t,state,'history');
    state.faults[operation] = key => operation === 'save' ? key.startsWith('history/') : key.startsWith('image/');
    const image = PNG.sync.write(new PNG({ width:1,height:1 })).toString('base64');
    assert.equal((await request('history',{ fileName:'Rollback history',image })).status,500);
    assert.equal(state.objects.size,0); assert.equal([...state.docs.keys()].filter(key => key.startsWith('image/')).length,0);
  }
});

test('failed history cleanup retains its uploading reservation and owner can retry deletion', async t => {
  for (const operation of ['deleteObject','deleteDoc']) {
    const state = fixture(), request = await api(t,state,'history');
    state.faults.save = () => true; state.faults[operation] = () => true;
    const image = PNG.sync.write(new PNG({ width:1,height:1 })).toString('base64');
    assert.equal((await request('history',{ fileName:'Retain history reservation',image })).status,500);
    const listed = await request('history/owner',undefined,'GET'); assert.equal(listed.status,200);
    const reservations = await listed.json();
    assert.equal(reservations.length,1);
    const { id,data:record } = reservations[0]; assert.equal(record.status,'uploading'); assert.equal(record.uid,'owner'); assert.equal(record.fileName,'Retain history reservation'); assert.equal(record.url,''); assert.ok(record.cleanupNotice);
    assert.equal((await request(`history/download/${id}`,undefined,'GET')).status,404);
    assert.equal((await request('history',{ fileName:'Retain history reservation',image })).status,409);
    const otherRequest = await api(t,state,'history','other');
    assert.equal((await otherRequest('history/owner',undefined,'GET')).status,403);
    assert.equal((await otherRequest(`history/${id}`,undefined,'DELETE')).status,403);
    state.faults[operation] = null; state.faults.save = null;
    assert.equal((await request(`history/${id}`,undefined,'DELETE')).status,200);
    assert.equal(state.objects.size,0); assert.equal(state.docs.has(`image/${id}`),false);
    assert.deepEqual(await (await request('history/owner',undefined,'GET')).json(),[]);
  }
});

test('profile synchronization derives NPM only from legacy thirteen-digit dummy addresses and preserves existing profiles', async () => {
  const state = fixture(), { ensureProfile } = state.load('users');
  state.accounts.set('new-email', { uid:'new-email',email:'student@example.com',displayName:'Student' });
  assert.equal((await ensureProfile({ uid:'new-email' })).nim,'');
  state.accounts.set('legacy', { uid:'legacy',email:'1234567890123@example.com',displayName:'Legacy' });
  assert.equal((await ensureProfile({ uid:'legacy' })).nim,'1234567890123');
  state.docs.set('users/owner', { ...state.docs.get('users/owner'),nim:'existing-private-npm',score:900 });
  await ensureProfile({ uid:'owner' });
  assert.equal(state.docs.get('users/owner').nim,'existing-private-npm'); assert.equal(state.docs.get('users/owner').score,900);
});

test('forum create rolls back earlier and partially saved images when Storage or Firestore fails', async t => {
  for (const failure of ['save','create']) {
    const state = fixture(), request = await api(t,state,'forum');
    state.faults[failure] = key => failure === 'save' ? key.endsWith('/1.png') : key.startsWith('forum/');
    const form = new FormData(); form.set('title','Rollback'); form.set('topics','No orphan objects');
    const png = PNG.sync.write(new PNG({ width:1,height:1 }));
    form.append('images',new Blob([png],{ type:'image/png' }),'one.png'); form.append('images',new Blob([png],{ type:'image/png' }),'two.png');
    assert.equal((await request('forum',form)).status,500);
    assert.equal(state.objects.size,0); assert.equal([...state.docs.keys()].filter(key => key.startsWith('forum/')).length,0);
  }
});

test('module create rolls back PDF if Firestore fails and leaves profile data untouched', async t => {
  const state = fixture(), request = await api(t,state,'modules');
  state.faults.create = key => key.startsWith('modul/');
  const form = new FormData(); form.set('namaModul','Test'); form.set('judulModul','Rollback');
  form.set('pdfFile',new Blob([fs.readFileSync(path.join(__dirname,'..','data','pdf','BAB 1.pdf'))],{ type:'application/pdf' }),'test.pdf');
  assert.equal((await request('modul',form)).status,500); assert.equal(state.objects.size,0); assert.equal(state.docs.size,1);
});

test('module replacement preserves old PDF on write failure and durably retries obsolete file cleanup', async t => {
  const state = fixture(), request = await api(t,state,'modules'), old = 'modules/lesson/old.pdf';
  state.docs.set('modul/lesson', { namaModul:'Original',judulModul:'Original',textMarkdown:'Keep',legacy:'Keep',pdfObject:old }); state.objects.set(old,Buffer.from('old'));
  async function replace() {
    const form = new FormData(); form.set('pdfFile',new Blob([fs.readFileSync(path.join(__dirname,'..','data','pdf','BAB 1.pdf'))],{ type:'application/pdf' }),'replacement.pdf');
    return request('modul/lesson',form,'PUT');
  }
  state.faults.update = key => key === 'modul/lesson';
  assert.equal((await replace()).status,500); assert.equal(state.docs.get('modul/lesson').pdfObject,old); assert.equal(state.objects.size,1);
  state.faults.update = null; state.faults.deleteObject = key => key === old;
  assert.equal((await replace()).status,500);
  const updated = state.docs.get('modul/lesson'); assert.notEqual(updated.pdfObject,old); assert.equal(updated.legacy,'Keep'); assert.equal(updated.textMarkdown,'Keep');
  assert.equal(updated.pendingPdfDeletes[0],old); assert.equal(state.objects.size,2);
  state.faults.deleteObject = null;
  assert.equal((await request('modul/lesson',{ order:2 },'PUT')).status,200);
  assert.equal(state.objects.size,1); assert.equal(state.objects.has(updated.pdfObject),true); assert.equal(state.docs.get('modul/lesson').pendingPdfDeletes.length,0);
});

test('forum and module delete retain document for retry after object deletion fails', async t => {
  for (const [name,route,document,object] of [['forum','forum/post','forum/post','forum/post/0.png'],['modules','modul/lesson','modul/lesson','modules/lesson/module.pdf']]) {
    const state = fixture(), request = await api(t,state,name);
    state.docs.set(document, { uid:'owner',imageObjects:[object],pdfObject:object }); state.objects.set(object,Buffer.from('media'));
    state.faults.deleteObject = () => true;
    assert.equal((await request(route,undefined,'DELETE')).status,500); assert.equal(state.docs.has(document),true); assert.equal(state.objects.has(object),true);
    state.faults.deleteObject = null; state.faults.deleteDoc = () => true;
    assert.equal((await request(route,undefined,'DELETE')).status,500); assert.equal(state.docs.has(document),true); assert.equal(state.objects.has(object),false);
    state.faults.deleteDoc = null;
    assert.equal((await request(route,undefined,'DELETE')).status,200); assert.equal(state.docs.has(document),false);
  }
});

test('forum keeps its owner and attachment reference until comment deletion succeeds', async t => {
  const state = fixture(), request = await api(t,state,'forum');
  state.docs.set('forum/post', { uid:'owner',imageObjects:['forum/post/0.png'] });
  state.docs.set('forum/post/comments/first', { uid:'owner',text:'Retry' }); state.objects.set('forum/post/0.png',Buffer.from('media'));
  state.faults.deleteComments = () => true;
  assert.equal((await request('forum/post',undefined,'DELETE')).status,500); assert.equal(state.docs.has('forum/post'),true);
  state.faults.deleteComments = null;
  assert.equal((await request('forum/post',undefined,'DELETE')).status,200); assert.equal(state.docs.has('forum/post/comments/first'),false);
});

test('pending deletes hide unavailable content and block writers that could orphan new media or comments', async t => {
  const modules = fixture(), moduleRequest = await api(t,modules,'modules');
  modules.docs.set('modul/lesson', { namaModul:'Delete',judulModul:'Delete',pdfObject:'modules/lesson/module.pdf' }); modules.objects.set('modules/lesson/module.pdf',Buffer.from('media'));
  modules.faults.deleteObject = () => true;
  assert.equal((await moduleRequest('modul/lesson',undefined,'DELETE')).status,500);
  assert.equal((await moduleRequest('modul/lesson',{ judulModul:'Cannot revive' },'PUT')).status,409);
  assert.equal((await moduleRequest('modul/lesson',undefined,'GET')).status,404);
  const forum = fixture(), forumRequest = await api(t,forum,'forum');
  forum.docs.set('forum/post', { uid:'owner',imageObjects:['forum/post/0.png'] }); forum.objects.set('forum/post/0.png',Buffer.from('media')); forum.faults.deleteObject = () => true;
  assert.equal((await forumRequest('forum/post',undefined,'DELETE')).status,500);
  assert.equal((await forumRequest('forum/post/comments',{ text:'Cannot orphan' })).status,409);
  assert.equal((await forumRequest('forum/post',undefined,'GET')).status,404);
  assert.equal([...forum.docs.keys()].filter(key => key.startsWith('forum/post/comments/')).length,0);
});

test('failed forum cleanup remains discoverable only to its owner and admins after a fresh list request', async t => {
  for (const failure of ['deleteObject','deleteComments','deleteDoc']) {
    const state = fixture(), owner = await api(t,state,'forum','owner',false), outsider = await api(t,state,'forum','outsider',false), admin = await api(t,state,'forum','moderator',true);
    state.docs.set('forum/post', { uid:'owner',title:'Cleanup retry',topics:'Unavailable body',imageObjects:['forum/post/0.png'],likes:2,likedBy:['owner'],bookmarks:['owner'] });
    state.docs.set('forum/post/comments/first', { uid:'owner',text:'Unavailable comment' }); state.objects.set('forum/post/0.png',Buffer.from('image'));
    state.faults[failure] = () => true;
    assert.equal((await owner('forum/post',undefined,'DELETE')).status,500);
    for (const route of ['forum/page','forum/posted/owner','user/posted/owner']) {
      const response = await owner(route,undefined,'GET'); assert.equal(response.status,200);
      const listed = await response.json(); assert.equal(listed.totalPosts,1);
      const row = listed.forumData[0]; assert.equal(row.id,'post'); assert.equal(row.data.deleting,true); assert.ok(row.data.cleanupNotice);
      assert.equal(row.data.title,'Cleanup retry'); assert.equal(row.data.uid,'owner'); assert.deepEqual(row.data.images,[]); assert.equal(row.data.topics,'');
      assert.equal(row.data.imageObjects,undefined); assert.equal(row.data.likedBy,undefined); assert.equal(row.user.email,undefined); assert.equal(row.user.nim,undefined);
      assert.equal((await (await outsider(`${route}?uid=owner&admin=true`,undefined,'GET')).json()).totalPosts,0);
    }
    assert.equal((await (await owner('forum/posted-all/owner',undefined,'GET')).json())[0].data.deleting,true);
    assert.equal((await (await admin('forum/page',undefined,'GET')).json()).forumData[0].data.deleting,true);
    assert.equal((await outsider('forum/post',undefined,'DELETE')).status,403);
    assert.equal((await owner('forum/post',undefined,'GET')).status,404);
    assert.equal((await owner('forum/post/comments',undefined,'GET')).status,404);
    for (const action of ['like','unlike','bookmark','unbookmark']) assert.equal((await owner(`forum/${action}/post`,{})).status,404);
    for (const action of ['like/post/is-liked','bookmark/post/is-bookmarked']) assert.equal((await owner(`forum/${action}`,undefined,'GET')).status,404);
    assert.equal(state.docs.get('forum/post').likes,2);
    state.faults[failure] = null;
    assert.equal((await owner('forum/post',undefined,'DELETE')).status,200);
    assert.equal(state.docs.has('forum/post'),false); assert.equal(state.docs.has('forum/post/comments/first'),false); assert.equal(state.objects.size,0);
    assert.equal((await (await owner('forum/page',undefined,'GET')).json()).totalPosts,0);
  }
});

test('failed module cleanup remains an admin-only cleanup row with no readable content', async t => {
  for (const failure of ['deleteObject','deleteDoc']) {
    const state = fixture(), admin = await api(t,state,'modules'), member = await api(t,state,'modules','member',false);
    state.docs.set('modul/lesson', { namaModul:'BAB 1',judulModul:'Cleanup retry',textData:'Unavailable body',textMarkdown:'Unavailable markdown',codeSampel:'Unavailable code',pdfObject:'modules/lesson/module.pdf',pendingPdfDeletes:['modules/lesson/old.pdf'] });
    state.objects.set('modules/lesson/module.pdf',Buffer.from('pdf')); state.objects.set('modules/lesson/old.pdf',Buffer.from('old pdf'));
    state.faults[failure] = () => true;
    assert.equal((await admin('modul/lesson',undefined,'DELETE')).status,500);
    const rows = await (await admin('modul',undefined,'GET')).json(); assert.equal(rows.length,1);
    assert.equal(rows[0].id,'lesson'); assert.equal(rows[0].data.deleting,true); assert.ok(rows[0].data.cleanupNotice); assert.equal(rows[0].data.judulModul,'Cleanup retry');
    assert.equal(rows[0].data.pdfPath,'');
    for (const field of ['pdfObject','pendingPdfDeletes','textData','textMarkdown','codeSampel']) assert.equal(rows[0].data[field],undefined);
    assert.deepEqual(await (await member('modul?admin=true',undefined,'GET')).json(),[]);
    assert.equal((await admin('modul/lesson',undefined,'GET')).status,404);
    assert.equal((await member('modul/lesson',undefined,'DELETE')).status,403);
    state.faults[failure] = null;
    assert.equal((await admin('modul/lesson',undefined,'DELETE')).status,200);
    assert.equal(state.objects.size,0); assert.equal(state.docs.has('modul/lesson'),false);
    assert.deepEqual(await (await admin('modul',undefined,'GET')).json(),[]);
  }
});
