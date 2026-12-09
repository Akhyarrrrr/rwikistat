const config = require('./config');
const express = require('express');
const cors = require('cors');
const multer = require('multer');
const { bucket } = require('./firebase');
const { requireAuth, asyncRoute } = require('./middleware');
const { objectName } = require('./files');
const { fail, own } = require('./validation');
const { registerUsers, registerAccount } = require('./users');
const { registerPractice } = require('./practice');
const { registerModules } = require('./modules');
const { registerForum } = require('./forum');
const { registerHistory } = require('./history');
const { registerChat } = require('./chat');
function createApp(options = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.use(cors({ origin:true, exposedHeaders:['Content-Disposition'] }));
  app.use(express.json({ limit:'8mb' }));
  app.use(express.urlencoded({ extended:false,limit:'1mb' }));
  app.get(['/health','/api/health'],(req,res) => res.json({ status:'ok',localOnly:true,projectId:config.projectId,ai:{ available:Boolean(process.env.GEMINI_API_KEY?.trim()),model:config.geminiModel } }));
  app.get('/api/config',(req,res) => res.json({ projectId:config.projectId,localOnly:true,aiAvailable:Boolean(process.env.GEMINI_API_KEY?.trim()),geminiModel:config.geminiModel }));
  app.get('/files/*',(req,res,next) => {
    if (req.params[0]?.startsWith('history/')) return requireAuth(req,res,next);
    next();
  },asyncRoute(async (req,res) => {
    const name = objectName(req.params[0]);
    if (name.startsWith('history/')) own(req,name.split('/')[1]);
    const file = bucket.file(name);
    const [exists] = await file.exists();
    if (!exists) throw fail(404,'File tidak ditemukan.');
    const [[metadata],[buffer]] = await Promise.all([file.getMetadata(),file.download()]);
    res.set('X-Content-Type-Options','nosniff').set('Cache-Control',name.startsWith('history/') ? 'private, no-store' : 'public, max-age=60').type(metadata.contentType || 'application/octet-stream').send(buffer);
  }));
  app.post('/api/auth/register',asyncRoute(registerAccount));
  app.use('/api',requireAuth);
  registerUsers(app); registerModules(app); registerForum(app); registerHistory(app); registerChat(app);
  if (options.compiler !== false) { require('./compiler').registerCompiler(app); registerPractice(app); }
  app.use((req,res) => res.status(404).json({ error:'Endpoint tidak ditemukan.' }));
  app.use((error,req,res,next) => {
    if (res.headersSent) return next(error);
    let status = error.status || 500;
    let message = error.message;
    if (error instanceof multer.MulterError) { status = error.code === 'LIMIT_FILE_SIZE' ? 413 : 400; message = 'Unggahan melebihi batas atau menggunakan field yang tidak didukung.'; }
    if (error.code === 'auth/email-already-exists') { status = 409; message = 'Email sudah terdaftar. Gunakan halaman Masuk.'; }
    if (error.code === 6) { status = 409; message = 'Data dengan identitas ini sudah tersedia.'; }
    if (error.code === 'auth/user-not-found' || error.code === 5 || error.code === 404) { status = 404; message = 'Data tidak ditemukan.'; }
    if (error.type === 'entity.parse.failed') { status = 400; message = 'JSON tidak valid.'; }
    if (status >= 500 && !error.status) { console.error('[api]',error.code || error.name,'Permintaan gagal.'); message = 'Layanan lokal belum siap. Periksa emulator dan log backend.'; }
    res.status(status).json({ error:message || 'Permintaan gagal.' });
  });
  return app;
}
module.exports = { createApp };
