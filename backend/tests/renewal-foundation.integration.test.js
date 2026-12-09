const test = require('node:test');
const assert = require('node:assert/strict');
const { once } = require('node:events');
const { randomUUID } = require('node:crypto');
const { PNG } = require('pngjs');
const { auth, firestore, bucket } = require('../src/firebase');
const { createApp } = require('../src/app');
const enabled = process.env.RUN_INTEGRATION === '1' || process.env.npm_lifecycle_event === 'test:integration';

test('renewal registration, profile privacy and optional module media against real emulators', { skip: !enabled, timeout:120000 }, async t => {
  const suffix = randomUUID(), users = [], modules = [], forums = [];
  const registrationEmail=`renewal-register-${suffix}@example.org`;
  const server = createApp({ compiler:false }).listen(0, '127.0.0.1');
  await once(server, 'listening');
  const base = `http://127.0.0.1:${server.address().port}`;
  t.after(async () => {
    for (const id of forums) {
      const ref = firestore.collection('forum').doc(id), snapshot = await ref.get();
      for (const name of snapshot.data()?.imageObjects || []) await bucket.file(name).delete({ ignoreNotFound:true });
      await firestore.recursiveDelete(ref);
    }
    for (const id of modules) {
      const ref = firestore.collection('modul').doc(id), snapshot = await ref.get();
      for (const name of [snapshot.data()?.pdfObject, ...(snapshot.data()?.pendingPdfDeletes || [])].filter(Boolean)) await bucket.file(name).delete({ ignoreNotFound:true });
      await ref.delete();
    }
    for (const uid of users) { await auth.deleteUser(uid).catch(() => {}); await firestore.collection('users').doc(uid).delete(); }
    const unfinished=await auth.getUserByEmail(registrationEmail).catch(error=>{if(error.code!=='auth/user-not-found')throw error;});
    if(unfinished){await auth.deleteUser(unfinished.uid);await firestore.collection('users').doc(unfinished.uid).delete();}
    server.close(); server.closeAllConnections();
    await firestore.terminate();
  });
  async function request(route, token, body, method = 'GET') {
    const headers = token ? { authorization:`Bearer ${token}` } : {};
    if (body && !(body instanceof FormData)) headers['content-type'] = 'application/json';
    return fetch(`${base}${route}`, { method, headers, body:body instanceof FormData ? body : body ? JSON.stringify(body) : undefined, signal:AbortSignal.timeout(15000) });
  }
  async function login(email, password = 'Registration123!') {
    const response = await fetch(`http://${process.env.FIREBASE_AUTH_EMULATOR_HOST}/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=local-demo-key`, { method:'POST',headers:{ 'content-type':'application/json' },body:JSON.stringify({ email,password,returnSecureToken:true }),signal:AbortSignal.timeout(10000) });
    assert.equal(response.status, 200);
    return (await response.json()).idToken;
  }
  const ownerEmail = `renewal-${suffix}@example.org`;
  const owner = await auth.createUser({ email:ownerEmail, password:'Registration123!', displayName:'Private member' }); users.push(owner.uid);
  const ownerToken = await login(ownerEmail);
  const adminEmail = `renewal-admin-${suffix}@example.org`;
  const administrator = await auth.createUser({ email:adminEmail, password:'Registration123!' }); users.push(administrator.uid);
  await auth.setCustomUserClaims(administrator.uid, { admin:true });
  const adminToken = await login(adminEmail);

  await t.test('public registration accepts email accounts and rejects invalid input without creating users', async () => {
    const email = registrationEmail;
    const response = await request('/api/auth/register', null, { name:'Email student', email, password:'Registration123!' }, 'POST');
    assert.equal(response.status, 201);
    const result = await response.json(); users.push(result.uid);
    assert.deepEqual(Object.keys(result).sort(), ['message','uid']);
    const token = await login(email);
    const profile = await (await request('/api/auth/me', token, {}, 'POST')).json();
    assert.equal(profile.email, email); assert.equal(profile.displayName, 'Email student'); assert.equal(profile.nim, '');
    assert.equal((await request('/api/auth/register', null, { name:'Duplicate',email,password:'Registration123!' }, 'POST')).status, 409);
    for (const input of [{ name:'A',email,password:'Registration123!' }, { name:'Member',email:'not-email',password:'Registration123!' }, { name:'Member',email,password:'short' }]) {
      assert.equal((await request('/api/auth/register', null, input, 'POST')).status, 400);
    }
  });
  await t.test('only owner and admin see private profile fields; forum envelopes expose an allowlist and no points', async () => {
    const sync = await request('/api/auth/me', ownerToken, {}, 'POST'); assert.equal(sync.status, 200);
    await firestore.collection('users').doc(owner.uid).update({ nim:'1234567890123',score:900,privateMarker:'hidden' });
    const own = await (await request(`/api/user/${owner.uid}`, ownerToken)).json();
    const adminView = await (await request(`/api/user/${owner.uid}`, adminToken)).json();
    assert.equal(own.email, ownerEmail); assert.equal(adminView.nim, '1234567890123');
    const outsider = await auth.createUser({ email:`outsider-${suffix}@example.org`,password:'Registration123!' }); users.push(outsider.uid);
    const outsiderToken = await login(outsider.email);
    const visible = await (await request(`/api/user/${owner.uid}`, outsiderToken)).json();
    assert.deepEqual(Object.keys(visible).sort(), ['displayName','photoURL','role','score','uid','verified']); assert.equal(visible.score, 0);
    assert.deepEqual(await (await request(`/api/user/${owner.uid}/score`, ownerToken)).json(), { score:0 });
    const form = new FormData(); form.set('title', 'Private author test'); form.set('topics', 'No personal fields');
    form.set('images', new Blob([PNG.sync.write(new PNG({ width:1,height:1 }))], { type:'image/png' }), 'plot.png');
    const post = await request('/api/forum', ownerToken, form, 'POST'); assert.equal(post.status, 201);
    const id = (await post.json()).id; forums.push(id);
    assert.equal((await request(`/api/forum/${id}/comments`, ownerToken, { text:'No points' }, 'POST')).status, 201);
    const envelope = await (await request(`/api/forum/${id}`, outsiderToken)).json();
    assert.deepEqual(Object.keys(envelope.user).sort(), ['displayName','photoURL','role','score','uid','verified']);
    assert.equal((await firestore.collection('users').doc(owner.uid).get()).data().score, 900);
    const forumRef = firestore.collection('forum').doc(id), image = (await forumRef.get()).data().imageObjects[0];
    assert.equal((await request(`/api/forum/${id}`, ownerToken, undefined, 'DELETE')).status, 200);
    assert.equal((await forumRef.get()).exists, false); assert.equal((await forumRef.collection('comments').get()).empty, true); assert.equal((await bucket.file(image).exists())[0], false);
  });
  await t.test('admin can create text-only modules, edit order and replace optional PDFs without losing legacy fields', async () => {
    const created = await request('/api/modul', adminToken, { namaModul:'Renewal test',judulModul:'Text lesson',chapter:9,textMarkdown:'Original',codeSampel:'print(1)' }, 'POST');
    assert.equal(created.status, 201);
    const id = (await created.json()).id; modules.push(id);
    const ref = firestore.collection('modul').doc(id);
    await ref.update({ legacyField:'preserved' });
    assert.equal((await request(`/api/modul/${id}`, ownerToken, { order:0 }, 'PUT')).status, 403);
    assert.equal((await request(`/api/modul/${id}`, adminToken, { order:-1 }, 'PUT')).status, 400);
    assert.equal((await request(`/api/modul/${id}`, adminToken, { order:0,judulModul:'Revised' }, 'PUT')).status, 200);
    let envelope = await (await request(`/api/modul/${id}`, ownerToken)).json();
    assert.equal(envelope.data.pdfPath, ''); assert.equal(envelope.data.textMarkdown, 'Original'); assert.equal(envelope.data.legacyField, 'preserved'); assert.equal(envelope.data.order, 0);
    const later = await request('/api/modul', adminToken, { namaModul:'Ordered later',judulModul:'Ordering fixture',chapter:1,order:9999 }, 'POST');
    assert.equal(later.status, 201); const laterId = (await later.json()).id; modules.push(laterId);
    const sorted = await (await request('/api/modul', ownerToken)).json();
    assert.ok(sorted.findIndex(module => module.id === id) < sorted.findIndex(module => module.id === laterId));
    const pdf = await require('node:fs/promises').readFile(require('node:path').join(__dirname,'..','data','pdf','BAB 1.pdf'));
    async function replacePdf() { const form = new FormData(); form.set('pdfFile', new Blob([pdf], { type:'application/pdf' }), 'lesson.pdf'); return request(`/api/modul/${id}`, adminToken, form, 'PUT'); }
    assert.equal((await replacePdf()).status, 200);
    const previousObject = (await ref.get()).data().pdfObject;
    assert.equal((await request(`/api/modul/${id}`, adminToken, { judulModul:'Keep PDF' }, 'PUT')).status, 200);
    assert.equal((await ref.get()).data().pdfObject, previousObject);
    assert.equal((await replacePdf()).status, 200);
    assert.equal((await bucket.file(previousObject).exists())[0], false);
    envelope = await (await request(`/api/modul/${id}`, ownerToken)).json();
    assert.equal((await fetch(envelope.data.pdfPath)).status, 200);
    const currentObject = (await ref.get()).data().pdfObject;
    assert.equal((await request(`/api/modul/${id}`, adminToken, undefined, 'DELETE')).status, 200);
    assert.equal((await bucket.file(currentObject).exists())[0], false); assert.equal((await ref.get()).exists, false);
  });
});
