import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const filename = new URL('../components/ImageHistoryCard.tsx',import.meta.url), localRequire = createRequire(filename);
const output = ts.transpileModule(fs.readFileSync(filename,'utf8'),{ compilerOptions:{ module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true } }).outputText;
const module = { exports:{} };
vm.runInNewContext(output,{ module,exports:module.exports,console,require:request => {
  if (request === '@/lib/api') return { apiFetch:async () => { throw new Error('Pending history must not download.'); } };
  if (request === '@/config.js') return { API_URL:'http://localhost:8080' };
  if (request === '@/components/SafeImage') return () => null;
  if (request.startsWith('@/public/')) return {};
  return localRequire(request);
} },{ filename:filename.pathname });
const ImageHistoryCard = module.exports.default;

test('unfinished history offers a labeled cleanup action without preview or download controls',() => {
  const html = renderToStaticMarkup(React.createElement(ImageHistoryCard,{ id:'pending-history',imageName:'Grafik belum selesai',imageUrl:'',status:'uploading',cleanupNotice:'Penyimpanan belum selesai. Hapus file sebelum mencoba lagi.' }));
  assert.match(html,/Grafik belum selesai/); assert.match(html,/Hapus file belum selesai/); assert.match(html,/Penyimpanan belum selesai/);
  assert.doesNotMatch(html,/>Lihat<|Memuat gambar|Unduh gambar/);
});

test('ready history retains its preview control',() => {
  const html = renderToStaticMarkup(React.createElement(ImageHistoryCard,{ id:'ready-history',imageName:'Grafik tersimpan',imageUrl:'/saved.png',status:'ready' }));
  assert.match(html,/>Lihat</); assert.doesNotMatch(html,/Hapus file belum selesai|Penyimpanan belum selesai/);
});
