const express = require('express');
const multer = require('multer');
const { randomUUID } = require('node:crypto');
const { firestore } = require('./firebase');
const { requireAdmin, asyncRoute } = require('./middleware');
const { text, fail, validPdf } = require('./validation');
const { saveBuffer, deleteObjects, fileUrl } = require('./files');
const { rewriteLegacyImageUrls } = require('./material-assets');
const upload = multer({ storage: multer.memoryStorage(), limits: { fileSize: 15 * 1024 * 1024, files: 1, fields: 10, fieldSize: 1024 * 1024 } });
function moduleEnvelope(req, doc) {
  const { pendingPdfDeletes, deleting, ...data } = doc.data();
  if (deleting) return { id:doc.id,data:{ namaModul:data.namaModul,judulModul:data.judulModul,pdfPath:'',deleting:true,cleanupNotice:'Penghapusan arsip belum selesai. Coba hapus kembali untuk membersihkan PDF.' } };
  for (const field of ['textData', 'textMarkdown']) {
    if (Object.hasOwn(data, field)) data[field] = rewriteLegacyImageUrls(data[field], objectPath => fileUrl(req, objectPath));
  }
  return { id: doc.id, data: { ...data, pdfPath: data.pdfObject ? fileUrl(req, data.pdfObject) : data.pdfPath || '' } };
}
function moduleFields(body, partial = false) {
  const data = {};
  for (const [key,label,max] of [['namaModul','Nama modul',100],['judulModul','Judul modul',200]]) {
    if (!partial || Object.hasOwn(body,key)) data[key] = text(body[key],label,max);
  }
  for (const key of ['textData','textMarkdown','codeSampel']) {
    if (Object.hasOwn(body,key)) {
      if (typeof body[key] !== 'string' || body[key].length > 500000) throw fail(400, `${key} harus berupa teks, maksimal 500000 karakter.`);
      data[key] = key === 'codeSampel' ? body[key] : rewriteLegacyImageUrls(body[key], objectPath => `/files/${objectPath}`);
    } else if (!partial) data[key] = '';
  }
  for (const key of ['chapter','order']) {
    if (Object.hasOwn(body,key)) {
      const value = body[key], number = typeof value === 'number' ? value : typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : NaN;
      if (!Number.isInteger(number) || number < (key === 'chapter' ? 1 : 0) || number > 10000) throw fail(400, `${key} tidak valid.`);
      data[key] = number;
    }
  }
  return data;
}
function registerModules(app) {
  const router = express.Router();
  const collection = firestore.collection('modul');
  router.get('/', asyncRoute(async (req, res) => {
    const docs = (await collection.get()).docs.filter(doc => !doc.data().deleting || req.user.admin === true).sort((a,b) => (a.data().order ?? a.data().chapter ?? 999) - (b.data().order ?? b.data().chapter ?? 999));
    res.json(docs.map(doc => moduleEnvelope(req, doc)));
  }));
  router.get('/:id', asyncRoute(async (req, res) => {
    const doc = await collection.doc(req.params.id).get();
    if (!doc.exists || doc.data().deleting) throw fail(404, 'Modul tidak ditemukan.');
    res.json(moduleEnvelope(req, doc));
  }));
  router.post('/', requireAdmin, upload.single('pdfFile'), asyncRoute(async (req, res) => {
    const data = { ...moduleFields(req.body), urlShiny:'' };
    if (req.file) await validPdf(req.file);
    const ref = collection.doc();
    if (req.file) data.pdfObject = `modules/${ref.id}/module.pdf`;
    try {
      if (req.file) await saveBuffer(data.pdfObject, req.file.buffer, 'application/pdf');
      await ref.create(data);
    } catch (error) { if (data.pdfObject) await deleteObjects([data.pdfObject]); throw error; }
    res.status(201).json({ id: ref.id, message: 'Modul berhasil ditambahkan.' });
  }));
  router.put('/:id', requireAdmin, upload.single('pdfFile'), asyncRoute(async (req, res) => {
    const data = moduleFields(req.body, true), ref = collection.doc(req.params.id);
    const current = await ref.get();
    if (!current.exists) throw fail(404, 'Modul tidak ditemukan.');
    if (current.data().deleting) throw fail(409, 'Penghapusan modul belum selesai. Coba hapus kembali.');
    if (req.file) { await validPdf(req.file); data.pdfObject = `modules/${ref.id}/${randomUUID()}.pdf`; }
    let pending;
    try {
      if (req.file) await saveBuffer(data.pdfObject, req.file.buffer, 'application/pdf');
      pending = await firestore.runTransaction(async tx => {
        const snapshot = await tx.get(ref);
        if (!snapshot.exists) throw fail(404, 'Modul tidak ditemukan.');
        const previous = snapshot.data();
        if (previous.deleting) throw fail(409, 'Penghapusan modul belum selesai. Coba hapus kembali.');
        const obsolete = [...new Set([...(previous.pendingPdfDeletes || []), ...(data.pdfObject && previous.pdfObject ? [previous.pdfObject] : [])])];
        tx.update(ref, { ...data, pendingPdfDeletes:obsolete });
        return obsolete;
      });
    } catch (error) { if (data.pdfObject) await deleteObjects([data.pdfObject]); throw error; }
    await deleteObjects(pending);
    if (pending.length) await firestore.runTransaction(async tx => {
      const snapshot = await tx.get(ref);
      if (snapshot.exists) tx.update(ref, { pendingPdfDeletes:(snapshot.data().pendingPdfDeletes || []).filter(name => !pending.includes(name)) });
    });
    res.json({ id:ref.id, message:'Modul berhasil diperbarui.' });
  }));
  router.delete('/:id', requireAdmin, asyncRoute(async (req, res) => {
    const ref = collection.doc(req.params.id);
    const snapshot = await firestore.runTransaction(async tx => {
      const current = await tx.get(ref);
      if (!current.exists) throw fail(404, 'Modul tidak ditemukan.');
      tx.update(ref, { deleting:true });
      return current;
    });
    await deleteObjects([snapshot.data().pdfObject, ...(snapshot.data().pendingPdfDeletes || [])].filter(Boolean));
    await ref.delete();
    res.json({ message: 'Modul berhasil dihapus.' });
  }));
  app.use('/api/modul', router);
}
module.exports = { registerModules };
