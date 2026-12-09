const express = require('express');
const crypto = require('node:crypto');
const multer = require('multer');
const { firestore, bucket, admin } = require('./firebase');
const { asyncRoute } = require('./middleware');
const { fail, text, own, validImage } = require('./validation');
const { saveBuffer, deleteObjects } = require('./files');
const upload = multer({ storage:multer.memoryStorage(),limits:{ fileSize:5*1024*1024,files:1,fields:5,fieldSize:7*1024*1024 } });
const history = firestore.collection('image');
function historyUrl(req,id) { return `${req.protocol}://${req.get('host')}/api/history/download/${id}`; }
function registerHistory(app) {
  const router = express.Router();
  const create = asyncRoute(async (req,res) => {
    const fileName = text(req.body.fileName,'Nama grafik',100);
    let buffer;
    if (req.body.sessionId) {
      const index=req.body.plotIndex===undefined?0:req.body.plotIndex;
      if(typeof index!=='number'&&!(typeof index==='string'&&/^\d+$/.test(index)))throw fail(400,'Nomor grafik harus berupa bilangan bulat.');
      buffer = await require('./compiler').getPlot(text(req.body.sessionId,'Sesi',100),req.user.uid,Number(index));
    }
    else if (req.file) {
      if (req.file.mimetype !== 'image/png') throw fail(400,'Riwayat harus berupa PNG.');
      buffer = req.file.buffer;
    } else if (typeof req.body.image === 'string') {
      const source = req.body.image.replace(/^data:image\/png;base64,/, '');
      if (!/^[A-Za-z0-9+/]+={0,2}$/.test(source) || source.length > 7*1024*1024) throw fail(400,'Data gambar tidak valid.');
      buffer = Buffer.from(source,'base64');
    }
    validImage(buffer,'image/png',true);
    // Deterministic per-owner name provides atomic duplicate protection.
    const id = crypto.createHash('sha256').update(`${req.user.uid}\0${fileName.toLowerCase()}`).digest('hex');
    const ref = history.doc(id), objectPath = `history/${req.user.uid}/${id}.png`;
    await firestore.runTransaction(async tx => {
      if ((await tx.get(ref)).exists) throw fail(409,'Anda sudah menggunakan nama grafik ini.');
      tx.create(ref,{ uid:req.user.uid,fileName,objectPath,status:'uploading',createdAt:admin.firestore.Timestamp.now() });
    });
    try {
      await saveBuffer(objectPath,buffer,'image/png');
      await ref.update({ status:'ready' });
    } catch (error) { await deleteObjects([objectPath]); await ref.delete(); throw error; }
    res.status(201).json({ id,message:'Grafik berhasil disimpan.',url:historyUrl(req,id) });
  });
  router.post(['/','/mobile'],upload.single('image'),create);
  router.get('/download/:id',asyncRoute(async (req,res) => {
    const snapshot = await history.doc(req.params.id).get();
    if (!snapshot.exists || snapshot.data().status !== 'ready') throw fail(404,'Grafik tidak ditemukan.');
    own(req,snapshot.data().uid);
    const [buffer] = await bucket.file(snapshot.data().objectPath).download();
    res.set('Cache-Control','private, no-store').type('png').send(buffer);
  }));
  router.delete(['/delete/:id','/:id'],asyncRoute(async (req,res) => {
    const ref = history.doc(req.params.id), snapshot = await ref.get();
    if (!snapshot.exists) throw fail(404,'Grafik tidak ditemukan.');
    own(req,snapshot.data().uid);
    await deleteObjects([snapshot.data().objectPath]);
    await ref.delete();
    res.json({ message:'Grafik berhasil dihapus.' });
  }));
  router.get('/:uid',asyncRoute(async (req,res) => {
    own(req,req.params.uid);
    const docs = (await history.where('uid','==',req.user.uid).get()).docs.sort((a,b) => b.data().createdAt.toMillis() - a.data().createdAt.toMillis());
    res.json(docs.map(doc => ({ id:doc.id,data:{ ...doc.data(),...(doc.data().status === 'ready' ? { url:historyUrl(req,doc.id) } : { url:'',cleanupNotice:'Penyimpanan gambar belum selesai. Hapus entri ini untuk membersihkan file sebelum mencoba lagi.' }) } })));
  }));
  app.use('/api/history',router);
}
module.exports = { registerHistory };
