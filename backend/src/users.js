const express = require('express');
const { auth, firestore, admin } = require('./firebase');
const { requireAdmin, asyncRoute } = require('./middleware');
const { fail, text, npmEmail, registrationFields } = require('./validation');
const users = firestore.collection('users');

async function createAccountProfile(data, nim = '') {
  const account = await auth.createUser(data);
  try {
    await users.doc(account.uid).create({ uid:account.uid, nim, email:data.email, displayName:data.displayName, photoURL:data.photoURL || '', verified:false, score:0, role:'member', createdAt:admin.firestore.Timestamp.now() });
  } catch (error) {
    try { await auth.deleteUser(account.uid); }
    catch (rollbackError) {
      console.error('[registration rollback]', account.uid);
      throw new AggregateError([error, rollbackError], 'Pembuatan akun gagal; pemulihan akun belum selesai.');
    }
    throw error;
  }
  return account.uid;
}
async function registerAccount(req, res) {
  const uid = await createAccountProfile(registrationFields(req.body));
  res.status(201).json({ uid, message:'Akun berhasil dibuat.' });
}
async function ensureProfile(token) {
  const account = await auth.getUser(token.uid);
  const ref = users.doc(token.uid);
  return firestore.runTransaction(async transaction => {
    const current = await transaction.get(ref);
    const role = account.customClaims?.admin === true ? 'admin' : 'member';
    if (!current.exists) {
      const profile = { uid: token.uid, displayName: account.displayName || account.email?.split('@')[0] || 'Pengguna', email: account.email || '', photoURL: account.photoURL || '', nim: /^(\d{13})@example\.com$/.exec(account.email || '')?.[1] || '', score: 0, role, verified: role === 'admin', createdAt: admin.firestore.Timestamp.now() };
      transaction.create(ref, profile);
      return profile;
    }
    const profile = { ...current.data(), uid: token.uid, role };
    if (current.data().role !== role) transaction.update(ref, { role });
    return profile;
  });
}
async function publicProfile(uid) {
  const snapshot = await users.doc(uid).get();
  const data = snapshot.exists ? snapshot.data() : {};
  return { uid, displayName:data.displayName || 'Pengguna dihapus', photoURL:data.photoURL || '', verified:data.verified === true, role:data.role === 'admin' ? 'admin' : 'member', score:0 };
}

function registerUsers(app) {
  app.post('/api/auth/me', asyncRoute(async (req, res) => res.json(await ensureProfile(req.user))));
  const router = express.Router();
  router.get('/', requireAdmin, asyncRoute(async (req, res) => res.json((await users.get()).docs.map(doc => ({ id: doc.id, data: doc.data() })))));
  router.post('/', requireAdmin, asyncRoute(async (req, res) => {
    const nim = text(req.body.nim, 'NPM', 13);
    const email = npmEmail(nim);
    const displayName = text(req.body.nama, 'Nama', 100);
    const password = text(req.body.password, 'Password', 128);
    if (password.length < 8) throw fail(400, 'Password minimal 8 karakter.');
    let photoURL = '';
    if (req.body.foto) {
      photoURL = text(req.body.foto, 'URL foto', 2048);
      try { if (!['http:','https:'].includes(new URL(photoURL).protocol)) throw new Error(); } catch { throw fail(400,'URL foto tidak valid.'); }
    }
    const uid = await createAccountProfile({ email, password, displayName, ...(photoURL ? { photoURL } : {}) }, nim);
    res.status(201).json({ uid, id:uid, message: 'Akun berhasil dibuat.' });
  }));
  router.get('/:uid/score', asyncRoute(async (req, res) => {
    const profile = await publicProfile(req.params.uid);
    res.json({ score: profile.score || 0 });
  }));
  router.get('/:uid', asyncRoute(async (req, res) => {
    const snapshot = await users.doc(req.params.uid).get();
    if (!snapshot.exists) throw fail(404, 'Pengguna tidak ditemukan.');
    res.json(req.user.uid === req.params.uid || req.user.admin === true ? snapshot.data() : await publicProfile(req.params.uid));
  }));
  router.post('/:uid', requireAdmin, asyncRoute(async (req, res) => {
    const ref = users.doc(req.params.uid);
    if (!(await ref.get()).exists) throw fail(404, 'Pengguna tidak ditemukan.');
    await ref.update({ verified: true });
    res.json({ message: 'Pengguna berhasil diverifikasi.' });
  }));
  router.delete('/:uid', requireAdmin, asyncRoute(async (req, res) => {
    if (req.params.uid === req.user.uid) throw fail(400, 'Admin tidak dapat menghapus akun sendiri.');
    try { await auth.deleteUser(req.params.uid); }
    catch (error) { if (error.code !== 'auth/user-not-found') throw error; }
    await users.doc(req.params.uid).delete();
    res.json({ message: 'Pengguna berhasil dihapus.' });
  }));
  app.use('/api/user', router);
}
module.exports = { registerUsers, registerAccount, ensureProfile, publicProfile };
