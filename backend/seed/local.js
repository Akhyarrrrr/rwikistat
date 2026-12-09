const fs = require('node:fs/promises');
const path = require('node:path');
const { auth, firestore, bucket, admin } = require('../src/firebase');
const { saveBuffer } = require('../src/files');
const { PNG } = require('pngjs');
const { needsLessonUpgrade } = require('./lesson-upgrades');
const { seedMaterialAssets } = require('./material-assets');
const accounts = [
  { uid:'demo-admin',nim:'0000000000001',displayName:'Admin Demo',role:'admin' },
  { uid:'demo-member-1',nim:'0000000000002',displayName:'Anggota Demo Satu',role:'member' },
  { uid:'demo-member-2',nim:'0000000000003',displayName:'Anggota Demo Dua',role:'member' },
];
const password = 'LocalDemo123!';
async function createMissingDoc(ref,data) {
  try { await ref.create(data); return true; } catch (error) {
    if (error.code !== 6 && error.code !== 'already-exists') throw error;
    if (!(await ref.get()).exists) throw error;
    return false;
  }
}
async function ensureSeedAccount(account) {
  const email = `${account.nim}@example.com`;
  try { await auth.getUser(account.uid); return false; } catch (error) {
    if (error.code !== 'auth/user-not-found') throw error;
  }
  let created = false;
  try {
    await auth.createUser({ uid:account.uid,email,password,displayName:account.displayName,emailVerified:true });
    created = true;
  } catch (error) {
    if (!['auth/uid-already-exists','auth/email-already-exists'].includes(error.code)) throw error;
    const existing = await auth.getUser(account.uid).catch(() => null);
    if (!existing || existing.email !== email) throw error;
  }
  if (account.role === 'admin') await auth.setCustomUserClaims(account.uid,{ admin:true });
  return created;
}
async function seed() {
  const result = { accountsCreated:0,profilesCreated:0,modulesCreated:0,modulesPreserved:0,modulesUpdated:0 };
  for (const account of accounts) {
    if (await ensureSeedAccount(account)) result.accountsCreated++;
    const ref = firestore.collection('users').doc(account.uid);
    if (await createMissingDoc(ref,{ ...account,email:`${account.nim}@example.com`,photoURL:'',verified:true,score:0,createdAt:admin.firestore.Timestamp.now() })) result.profilesCreated++;
  }
  for (let chapter = 1; chapter <= 10; chapter++) {
    const ref = firestore.collection('modul').doc(`chapter-${String(chapter).padStart(2,'0')}`);
    const existing = await ref.get();
    if (existing.exists) {
      if (needsLessonUpgrade(chapter, existing.data())) {
        const code = await fs.readFile(path.join(__dirname,'..','data','code',`codeSample${chapter}.R`),'utf8');
        const updated = await firestore.runTransaction(async tx => {
          const current = await tx.get(ref);
          if (!needsLessonUpgrade(chapter, current.data())) return false;
          tx.update(ref, { codeSampel:code,seedVersion:2 });
          return true;
        });
        if (updated) result.modulesUpdated++;
      }
      result.modulesPreserved++; continue;
    }
    const base = path.join(__dirname,'..','data');
    const [markdown,code,pdf] = await Promise.all([
      fs.readFile(path.join(base,'module',`Modul-${chapter}.md`),'utf8'),
      fs.readFile(path.join(base,'code',`codeSample${chapter}.R`),'utf8'),
      fs.readFile(path.join(base,'pdf',`BAB ${chapter}.pdf`)),
    ]);
    const pdfObject = `modules/chapter-${String(chapter).padStart(2,'0')}/module.pdf`;
    if (!(await bucket.file(pdfObject).exists())[0]) await saveBuffer(pdfObject,pdf,'application/pdf');
    if (await createMissingDoc(ref,{ chapter,namaModul:`BAB ${chapter}`,judulModul:markdown.split(/\r?\n/)[0].replace(/^#\s*/,''),textData:markdown,textMarkdown:markdown,codeSampel:code,pdfObject,urlShiny:'',seedVersion:1 })) result.modulesCreated++;
    else result.modulesPreserved++;
  }
  const forumRef = firestore.collection('forum').doc('demo-welcome');
  const commentRef = forumRef.collection('comments').doc('demo-reply');
  const imageObject = 'forum/demo-welcome/example.png';
  if (!(await forumRef.get()).exists && !(await bucket.file(imageObject).exists())[0]) {
    const image = new PNG({ width:120,height:80 });
    image.data.fill(255);
    for (let x=10;x<110;x++) for (let dy=0;dy<3;dy++) {
      const y = Math.round(65-(x-10)*0.5)+dy, index=(y*120+x)*4;
      image.data[index]=0; image.data[index+1]=114; image.data[index+2]=107;
    }
    await saveBuffer(imageObject,PNG.sync.write(image),'image/png');
  }
  result.forumCreated = false; result.commentCreated = false;
  const seededForum = await firestore.runTransaction(async tx => {
    const changes = { forumCreated:false,commentCreated:false };
    const [forum,comment] = await Promise.all([tx.get(forumRef),tx.get(commentRef)]);
    if (!forum.exists) {
      tx.create(forumRef,{ title:'Diskusi contoh: rata-rata pada R',topics:'Bagaimana menghitung rata-rata data 1 sampai 5? Coba jalankan mean(1:5) di compiler.',uid:'demo-member-1',createdAt:admin.firestore.Timestamp.now(),imageObjects:[imageObject],likes:0,likedBy:[],bookmarks:[],commentsCount:comment.exists ? 1 : 0,seedVersion:1 });
      changes.forumCreated = true;
    }
    if (!comment.exists) {
      tx.create(commentRef,{ text:'mean(1:5) menghasilkan 3. Grafik contoh juga tersedia sebagai lampiran diskusi.',uid:'demo-member-2',createdAt:admin.firestore.Timestamp.now(),seedVersion:1 });
      tx.set(forumRef,{ commentsCount:admin.firestore.FieldValue.increment(1) },{ merge:true });
      changes.commentCreated = true;
    }
    return changes;
  });
  Object.assign(result,seededForum);
  result.materialAssets = await seedMaterialAssets(bucket, saveBuffer);
  return result;
}
if (require.main === module) seed().then(result => { console.log(JSON.stringify(result)); return firestore.terminate(); }).catch(error => { console.error('Seed lokal gagal:',error.code || error.name,error.message); process.exitCode = 1; });
module.exports = { seed,accounts,password,createMissingDoc,ensureSeedAccount };
