const path = require('node:path');
require('dotenv').config({ path: path.join(__dirname, '..', '.env.local'), quiet: true });
function localEndpoint(value, fallback) {
  const endpoint = value || fallback;
  if (!/^(localhost|127\.0\.0\.1):\d{1,5}$/.test(endpoint)) throw new Error('Emulator harus menggunakan host loopback localhost atau 127.0.0.1.');
  const port = Number(endpoint.split(':')[1]);
  if (port < 1 || port > 65535) throw new Error('Port emulator tidak valid.');
  return endpoint;
}
const projectId = process.env.FIREBASE_PROJECT_ID || 'demo-rwikistat';
if (projectId !== 'demo-rwikistat' || (process.env.GCLOUD_PROJECT && process.env.GCLOUD_PROJECT !== projectId) || (process.env.GOOGLE_CLOUD_PROJECT && process.env.GOOGLE_CLOUD_PROJECT !== projectId)) throw new Error('API lokal hanya menerima project demo-rwikistat.');
for (const [name, fallback] of Object.entries({ FIREBASE_AUTH_EMULATOR_HOST: '127.0.0.1:9099', FIRESTORE_EMULATOR_HOST: '127.0.0.1:8090', FIREBASE_STORAGE_EMULATOR_HOST: '127.0.0.1:9199' })) process.env[name] = localEndpoint(process.env[name], fallback);
// The GCS SDK prefers STORAGE_EMULATOR_HOST; never allow a stale global value
// to bypass the validated Firebase emulator endpoint.
process.env.STORAGE_EMULATOR_HOST = `http://${process.env.FIREBASE_STORAGE_EMULATOR_HOST}`;
process.env.GCLOUD_PROJECT = projectId;
process.env.GOOGLE_CLOUD_PROJECT = projectId;
module.exports = { projectId, bucketName: `${projectId}.appspot.com`, geminiModel: process.env.GEMINI_MODEL || 'gemini-3.5-flash-lite', geminiTimeout: Math.min(30000, Math.max(1000, Number(process.env.GEMINI_TIMEOUT_MS) || 20000)), localEndpoint };
