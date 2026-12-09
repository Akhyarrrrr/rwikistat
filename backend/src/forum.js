const express = require('express');
const multer = require('multer');
const { firestore, admin } = require('./firebase');
const { asyncRoute } = require('./middleware');
const { text, fail, own, page, validImage } = require('./validation');
const { saveBuffer, deleteObjects, fileUrl } = require('./files');
const { publicProfile, ensureProfile } = require('./users');
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 5 * 1024 * 1024, files: 3, fields: 5, fieldSize: 100000 } });
const forums = firestore.collection('forum');
async function forumEnvelope(req, doc) {
  const { deleting, ...data } = doc.data();
  if (deleting) return { id:doc.id,data:{ uid:data.uid,title:data.title,topics:'',images:[],likes:0,deleting:true,cleanupNotice:'Penghapusan diskusi belum selesai. Coba hapus kembali untuk membersihkan lampiran dan komentar.' },user:await publicProfile(data.uid),commentsCount:0,commentCount:0 };
  return { id: doc.id, data: { ...data, images: (data.imageObjects || []).map(name => fileUrl(req, name)) }, user: await publicProfile(data.uid), commentsCount: data.commentsCount || 0, commentCount: data.commentsCount || 0 };
}
function newest(a, b) { return (b.data().createdAt?.toMillis?.() || 0) - (a.data().createdAt?.toMillis?.() || 0); }
function matchingPosts(req,docs) {
  docs = docs.filter(doc => !doc.data().deleting || doc.data().uid === req.user.uid || req.user.admin === true);
  const query = String(req.query.query || req.query.search || '').trim().toLowerCase();
  if (query.length > 100) throw fail(400,'Kata pencarian maksimal 100 karakter.');
  if (query) docs = docs.filter(doc => `${doc.data().title} ${doc.data().topics}`.toLowerCase().includes(query));
  const sort = req.query.sort || 'newest';
  const comparators = {
    newest,
    oldest:(a,b) => newest(b,a),
    mostLiked:(a,b) => (b.data().likes || 0)-(a.data().likes || 0) || newest(a,b),
    mostBookmarked:(a,b) => (b.data().bookmarks || []).length-(a.data().bookmarks || []).length || newest(a,b),
  };
  if (!Object.hasOwn(comparators,sort)) throw fail(400,'Urutan diskusi tidak valid.');
  return docs.sort(comparators[sort]);
}
async function listForum(req, res, type, all = false) {
  let query = forums;
  if (type === 'posted') query = query.where('uid', '==', req.params.uid);
  if (type === 'bookmarks') { own(req, req.params.uid); query = query.where('bookmarks', 'array-contains', req.params.uid); }
  const docs = matchingPosts(req,(await query.get()).docs);
  const pageSize = Math.max(1,Math.min(50,Number.parseInt(req.query.limit,10) || 5));
  const currentPage = page(req.query.page), totalPages = Math.ceil(docs.length / pageSize);
  const selected = all ? docs : docs.slice((currentPage - 1) * pageSize, currentPage * pageSize);
  const data = await Promise.all(selected.map(doc => forumEnvelope(req, doc)));
  if (all) return res.json(data);
  if (type === 'bookmarks') return res.json({ bookmarks: data, bookmarkedForums: data, currentBookmarkPage: currentPage, totalBookmarkPages: totalPages, currentPage, totalPages, totalBookmarks: docs.length });
  res.json({ forumData: data, currentPage, totalPages, totalPosts: docs.length });
}
function registerForum(app) {
  const router = express.Router();
  router.get(['/','/page'], asyncRoute((req,res) => listForum(req,res)));
  router.get('/search', asyncRoute(async (req,res) => {
    const query = text(req.query.query, 'Kata pencarian', 100).toLowerCase();
    const docs = matchingPosts(req,(await forums.get()).docs.filter(doc => `${doc.data().title} ${doc.data().topics}`.toLowerCase().includes(query))).slice(0,100);
    res.json(await Promise.all(docs.map(doc => forumEnvelope(req,doc))));
  }));
  for (const type of ['posted','bookmarks']) {
    router.get(`/${type}/:uid`, asyncRoute((req,res) => listForum(req,res,type)));
    router.get(`/${type}-all/:uid`, asyncRoute((req,res) => listForum(req,res,type,true)));
  }
  router.get('/user/:uid', asyncRoute(async (req,res) => res.json(await publicProfile(req.params.uid))));
  router.post('/', upload.array('images',3), asyncRoute(async (req,res) => {
    const title = text(req.body.title,'Judul',200), topics = text(req.body.topics,'Isi diskusi',50000);
    for (const file of req.files || []) validImage(file.buffer,file.mimetype);
    await ensureProfile(req.user);
    const ref = forums.doc(), imageObjects = [];
    try {
      for (const [index,file] of (req.files || []).entries()) {
        const object = `forum/${ref.id}/${index}.${file.mimetype === 'image/png' ? 'png' : 'jpg'}`;
        imageObjects.push(object); await saveBuffer(object,file.buffer,file.mimetype);
      }
      await ref.create({ title,topics,uid:req.user.uid,createdAt:admin.firestore.Timestamp.now(),likes:0,likedBy:[],bookmarks:[],imageObjects,commentsCount:0 });
    } catch (error) { await deleteObjects(imageObjects); throw error; }
    res.status(201).json({ id:ref.id,message:'Diskusi berhasil ditambahkan.' });
  }));
  for (const [action,field,enabled,result] of [['like','likedBy',true,'isLiked'],['unlike','likedBy',false,'isLiked'],['bookmark','bookmarks',true,'isBookmarked'],['unbookmark','bookmarks',false,'isBookmarked']]) {
    router.post(`/${action}/:id`,asyncRoute(async (req,res) => {
      await firestore.runTransaction(async tx => {
        const ref = forums.doc(req.params.id), snapshot = await tx.get(ref);
        if (!snapshot.exists || snapshot.data().deleting) throw fail(404,'Diskusi tidak ditemukan.');
        const values = new Set(snapshot.data()[field] || []);
        if (enabled) values.add(req.user.uid); else values.delete(req.user.uid);
        const changes = { [field]:[...values] };
        if (field === 'likedBy') changes.likes = values.size;
        tx.update(ref,changes);
      });
      res.json({ [result]:enabled,message:'Diskusi berhasil diperbarui.' });
    }));
  }
  for (const [kind,field,result] of [['like','likedBy','isLiked'],['bookmark','bookmarks','isBookmarked']]) {
    router.get(`/${kind}/:id/is-${kind === 'like' ? 'liked' : 'bookmarked'}`,asyncRoute(async (req,res) => {
      const snapshot = await forums.doc(req.params.id).get();
      if (!snapshot.exists || snapshot.data().deleting) throw fail(404,'Diskusi tidak ditemukan.');
      res.json({ [result]:(snapshot.data()[field] || []).includes(req.user.uid) });
    }));
  }
  router.post('/:topicId/comments',asyncRoute(async (req,res) => {
    const content = text(req.body.text,'Komentar',10000);
    await ensureProfile(req.user);
    const ref = forums.doc(req.params.topicId), comment = ref.collection('comments').doc();
    await firestore.runTransaction(async tx => {
      const snapshot = await tx.get(ref);
      if (!snapshot.exists) throw fail(404,'Diskusi tidak ditemukan.');
      if (snapshot.data().deleting) throw fail(409,'Penghapusan diskusi belum selesai. Coba hapus kembali.');
      tx.create(comment,{ text:content,uid:req.user.uid,createdAt:admin.firestore.Timestamp.now() });
      tx.update(ref,{ commentsCount:admin.firestore.FieldValue.increment(1) });
    });
    res.status(201).json({ id:comment.id,message:'Komentar berhasil ditambahkan.' });
  }));
  router.get('/:topicId/comments',asyncRoute(async (req,res) => {
    const ref = forums.doc(req.params.topicId);
    const snapshot = await ref.get();
    if (!snapshot.exists || snapshot.data().deleting) throw fail(404,'Diskusi tidak ditemukan.');
    const docs = (await ref.collection('comments').orderBy('createdAt','desc').get()).docs;
    res.json(await Promise.all(docs.map(async doc => ({ id:doc.id,data:doc.data(),user:await publicProfile(doc.data().uid) }))));
  }));
  router.get('/:id',asyncRoute(async (req,res) => {
    const snapshot = await forums.doc(req.params.id).get();
    if (!snapshot.exists || snapshot.data().deleting) throw fail(404,'Diskusi tidak ditemukan.');
    res.json(await forumEnvelope(req,snapshot));
  }));
  router.delete('/:id',asyncRoute(async (req,res) => {
    const ref = forums.doc(req.params.id);
    const snapshot = await firestore.runTransaction(async tx => {
      const current = await tx.get(ref);
      if (!current.exists) throw fail(404,'Diskusi tidak ditemukan.');
      if (req.user.admin !== true) own(req,current.data().uid);
      tx.update(ref, { deleting:true });
      return current;
    });
    await deleteObjects(snapshot.data().imageObjects || []);
    await firestore.recursiveDelete(ref.collection('comments'));
    await ref.delete();
    res.json({ message:'Diskusi berhasil dihapus.' });
  }));
  app.use('/api/forum',router);
  app.get('/api/user/posted/:uid',asyncRoute((req,res) => listForum(req,res,'posted')));
  app.get('/api/user/posted-all/:uid',asyncRoute((req,res) => listForum(req,res,'posted',true)));
}
module.exports = { registerForum };
