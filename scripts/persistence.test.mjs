import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);

test('persistence snapshot includes progress beneath a parent without a document', async () => {
  const progress = { path: 'learningProgress/alice/lessons/lesson-04-center', get: async () => ({ exists: true, data: () => ({ completed: true, revision: 1 }) }), listCollections: async () => [] };
  const lessons = { get: async () => ({ docs: [{ id: 'lesson-04-center', ref: progress, data: () => ({ completed: true }) }] }), listDocuments: async () => [progress] };
  const parent = { path: 'learningProgress/alice', get: async () => ({ exists: false }), listCollections: async () => [lessons] };
  const parents = { get: async () => ({ docs: [] }), listDocuments: async () => [parent] };
  const firebase = { firestore: { listCollections: async () => [parents] }, bucket: { getFiles: async () => [[]] }, auth: { listUsers: async () => ({ users: [] }) } };
  const filename = path.resolve('scripts/check-persistence.cjs');
  const source = fs.readFileSync(filename, 'utf8');
  const sandbox = { module: { exports: {} }, __dirname: path.dirname(filename), require: name => name === '../backend/src/firebase' ? firebase : require(name) };
  vm.runInNewContext(source.slice(0, source.indexOf('(async()=>{')) + '\nmodule.exports=snapshot;', sandbox);
  const result = await sandbox.module.exports();
  assert.equal(result.documents.length, 1);
  assert.equal(result.documents[0].path, progress.path);
  assert.equal(result.documents[0].data.completed, true);
});
