const config = require('./config');
const { generateKeyPairSync } = require('node:crypto');
const { getApps, initializeApp, cert } = require('firebase-admin/app');
const { getAuth } = require('firebase-admin/auth');
const { getFirestore, Timestamp, FieldValue } = require('firebase-admin/firestore');
const { getStorage } = require('firebase-admin/storage');
// An ephemeral dummy key satisfies Admin SDK's credential type checks without
// reading ADC, environment credentials, service-account JSON, or a cloud key.
// Config has already required loopback emulator endpoints for every service.
const dummyKey = generateKeyPairSync('rsa', { modulusLength:2048, privateKeyEncoding:{ type:'pkcs8',format:'pem' }, publicKeyEncoding:{ type:'spki',format:'pem' } }).privateKey;
const app = getApps().find(candidate => candidate.name === 'rwikistat-local') || initializeApp({ projectId: config.projectId, storageBucket: config.bucketName, credential:cert({ projectId:config.projectId,clientEmail:'local-emulator@demo-rwikistat.iam.gserviceaccount.com',privateKey:dummyKey }) }, 'rwikistat-local');
const auth = getAuth(app);
const firestore = getFirestore(app);
const bucket = getStorage(app).bucket();
const admin = { firestore: { Timestamp, FieldValue } };
module.exports = { admin, auth, firestore, bucket };
