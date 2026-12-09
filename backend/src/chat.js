const express = require('express');
const { firestore, admin } = require('./firebase');
const { asyncRoute } = require('./middleware');
const { fail, text, own } = require('./validation');
const config = require('./config');
const inFlight = new Set();
const contextFields={lessonId:100,lessonTitle:200,question:5000,code:20000,error:4000};
function reviewedContext(body){
  if(body.context==null)return null;
  if(body.contextReviewed!==true)throw fail(400,'Tinjau konteks dan setujui pengirimannya terlebih dahulu.');
  if(typeof body.context!=='object'||Array.isArray(body.context))throw fail(400,'Konteks tidak valid.');
  const context={};
  for(const [key,max] of Object.entries(contextFields)){
    const value=body.context[key];
    if(value==null||value==='')continue;
    if(typeof value!=='string'||value.length>max)throw fail(400,`Konteks ${key} maksimal ${max} karakter.`);
    if(value.trim())context[key]=value.trim();
  }
  return Object.keys(context).length?context:null;
}
function userContent(message,context){
  if(!context)return message;
  const selected=Object.entries(context).filter(([key,value])=>Object.hasOwn(contextFields,key)&&typeof value==='string').map(([key,value])=>`${key}: ${value.slice(0,contextFields[key])}`).join('\n\n');
  return `${message}\n\nKonteks yang telah ditinjau pengguna:\n${selected}`;
}
function chatContents(previous,message,context){
  const contents=previous.slice(-10).flatMap(turn=>[
    {role:'user',parts:[{text:turn.message.slice(0,8000)}]},
    {role:'model',parts:[{text:turn.response.slice(0,12000)}]},
  ]);
  contents.push({role:'user',parts:[{text:userContent(message,context)}]});
  return contents;
}
async function generateReply(contents, options = {}) {
  const key = (options.key ?? process.env.GEMINI_API_KEY)?.trim();
  if (!key) throw fail(503,'Chat AI belum tersedia. Atur GEMINI_API_KEY baru pada backend/.env.local.');
  const fetcher = options.fetch || fetch;
  const response = await fetcher(`https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(config.geminiModel)}:generateContent`, {
    method:'POST', headers:{ 'content-type':'application/json','x-goog-api-key':key }, signal:AbortSignal.timeout(config.geminiTimeout),
    body:JSON.stringify({ systemInstruction:{ parts:[{ text:'Anda adalah tutor RWikiStat. Bantu belajar statistika dan bahasa R dalam bahasa Indonesia, dengan penjelasan yang akurat dan kode yang dapat dicoba.' }] }, contents, generationConfig:{ maxOutputTokens:2048 } }),
  }).catch(error => { if (error.name === 'TimeoutError' || error.name === 'AbortError') throw fail(504,'Layanan AI terlalu lama merespons. Coba kembali.'); throw fail(502,'Layanan AI tidak dapat dihubungi.'); });
  if (response.status === 429) throw fail(429,'Kuota atau batas permintaan Gemini tercapai. Coba lagi nanti.');
  if (!response.ok) throw fail(response.status === 404 ? 503 : 502, response.status === 404 ? 'Model Gemini tidak tersedia. Periksa GEMINI_MODEL pada backend.' : 'Layanan Gemini menolak permintaan. Periksa konfigurasi backend.');
  const data = await response.json().catch(error => { throw fail(error.name === 'TimeoutError' || error.name === 'AbortError' ? 504 : 502,'Jawaban Gemini tidak dapat dibaca. Silakan coba kembali.'); });
  const result = data.candidates?.[0]?.content?.parts?.map(part => part.text || '').join('').trim();
  if (!result) throw fail(502,'Gemini tidak mengembalikan jawaban teks. Silakan coba pertanyaan lain.');
  return result;
}
async function conversation(uid) {
  return (await firestore.collection('chats').where('userId','==',uid).get()).docs.sort((a,b) => (a.data().timestamp?.toMillis() || 0) - (b.data().timestamp?.toMillis() || 0));
}
function registerChat(app) {
  const router = express.Router();
  router.get('/chats/:uid',asyncRoute(async (req,res) => {
    own(req,req.params.uid);
    res.json((await conversation(req.user.uid)).map(doc => ({ id:doc.id,...doc.data() })));
  }));
  router.delete('/chats/:uid',asyncRoute(async (req,res) => {
    own(req,req.params.uid);
    if (inFlight.has(req.user.uid)) throw fail(409,'Tunggu jawaban AI selesai sebelum menghapus percakapan.');
    const docs = await conversation(req.user.uid);
    const writer = firestore.bulkWriter();
    for (const doc of docs) writer.delete(doc.ref);
    await writer.close();
    res.json({ message:'Percakapan berhasil dihapus.' });
  }));
  router.get('/responses/:id',asyncRoute(async (req,res) => {
    const doc = await firestore.collection('chats').doc(req.params.id).get();
    if (!doc.exists) throw fail(404,'Percakapan tidak ditemukan.');
    own(req,doc.data().userId);
    res.json([{ id:doc.id,response:doc.data().response,timestamp:doc.data().timestamp }]);
  }));
  router.post('/chat',asyncRoute(async (req,res) => {
    const message = text(req.body.userMessage,'Pesan',8000);
    const context=reviewedContext(req.body);
    if (!process.env.GEMINI_API_KEY?.trim()) throw fail(503,'Chat AI belum tersedia. Atur GEMINI_API_KEY baru pada backend/.env.local.');
    if (inFlight.has(req.user.uid)) throw fail(429,'Tunggu jawaban sebelumnya selesai.');
    inFlight.add(req.user.uid);
    try {
      const previous = (await conversation(req.user.uid)).slice(-10);
      const contents=chatContents(previous.map(doc=>doc.data()),message,context);
      const response = await generateReply(contents);
      await firestore.collection('chats').add({ userId:req.user.uid,message,response,...(context?{context}:{}),timestamp:admin.firestore.Timestamp.now() });
      res.json({ response });
    } finally { inFlight.delete(req.user.uid); }
  }));
  app.use('/api/chatbot',router);
}
module.exports = { registerChat, generateReply, reviewedContext, userContent, chatContents };
