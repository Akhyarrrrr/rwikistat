import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createRequire } from 'node:module';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

function component(path, mocks) {
  const filename = new URL(path, import.meta.url), require = createRequire(filename), compiled = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(filename, 'utf8'), { compilerOptions: { module: ts.ModuleKind.CommonJS, jsx: ts.JsxEmit.ReactJSX, esModuleInterop:true } }).outputText;
  new Function('require', 'module', 'exports', code)(name => Object.hasOwn(mocks, name) ? mocks[name] : require(name), compiled, compiled.exports);
  return compiled.exports.default;
}
const post = { id:'pending', data:{ uid:'owner', title:'Cleanup retry', topics:'Hidden body', images:['/private.png'], likes:3, deleting:true, cleanupNotice:'Penghapusan belum selesai.' }, user:{ uid:'owner', displayName:'Owner', photoURL:'/avatar.png' }, commentCount:2 };
const link = ({ href, children, ...props }) => React.createElement('a', { href, ...props }, children);
const image = ({unoptimized,...props}) => React.createElement('img', props);

test('pending forum cards render only cleanup information and an authorized retry action', () => {
  for (const account of [{user:{uid:'owner'},isAdmin:false},{user:{uid:'admin'},isAdmin:true}]) {
    const Card = component('../components/forum/ForumCard.tsx', { 'next/link':link, '@/components/SafeImage':image, '@/app/context/authContext':{UserAuth:() => account}, '@/components/community/api':{} });
    const html = renderToStaticMarkup(React.createElement(Card, {post,onChange(){},onDelete(){}}));
    assert.match(html,/Cleanup retry/); assert.match(html,/Penghapusan belum selesai/); assert.match(html,/Coba hapus kembali/);
    assert.doesNotMatch(html,/<a |<img |Hidden body|Suka|Simpan|komentar|Salin tautan/);
  }
});

test('pending archive cards retain admin retry without reader or PDF links', () => {
  const row = {id:'pending',data:{namaModul:'BAB 1',judulModul:'Cleanup retry',pdfPath:'/private.pdf',deleting:true,cleanupNotice:'Penghapusan belum selesai.'}};
  const Archive = component('../app/(default)/modul/page.tsx', { 'next/link':link, react:{...React,useState:initial => React.useState(Array.isArray(initial) ? [row] : initial === true ? false : initial)}, '@/app/context/authContext':{UserAuth:() => ({isAdmin:true})}, '@/components/community/api':{}, '@/lib/learning':{mediaUrl:value => value} });
  const html = renderToStaticMarkup(React.createElement(Archive));
  assert.match(html,/Cleanup retry/); assert.match(html,/Penghapusan belum selesai/); assert.match(html,/Coba hapus kembali/);
  assert.equal(html.includes('href="/modul/pending'),false); assert.doesNotMatch(html,/Baca modul|Buka PDF|private[.]pdf/);
});

test('pending forum retry shows a disabled busy action and preserves a cleanup error', () => {
  let slot = 0; const states = ['delete','Storage unavailable','',false];
  const Card = component('../components/forum/ForumCard.tsx', { react:{...React,useState:initial => React.useState(states[slot++] ?? initial)}, 'next/link':link, '@/components/SafeImage':image, '@/app/context/authContext':{UserAuth:() => ({user:{uid:'owner'},isAdmin:false})}, '@/components/community/api':{} });
  const html = renderToStaticMarkup(React.createElement(Card,{post,onChange(){},onDelete(){}}));
  assert.match(html,/aria-busy="true"/); assert.match(html,/disabled=""/); assert.match(html,/Menghapus/); assert.match(html,/role="alert"[^>]*>Storage unavailable/);
});

test('a cached web detail hides comments and its composer once deletion starts', () => {
  let slot=0; const states=[post,[{id:'comment',data:{uid:'owner',text:'Cached comment'},user:{uid:'owner'}}],false,false,'','',false,true];
  const Detail=component('../app/(default)/forum/[forumId]/page.tsx', {react:{...React,useState:initial => React.useState(states[slot++] ?? initial)},'next/link':link,'next/navigation':{useParams:() => ({forumId:'pending'}),useRouter:() => ({replace(){}})},'@/app/context/authContext':{UserAuth:() => ({user:{uid:'owner'}})},'@/components/community/api':{},'@/components/community/useSavedDraft':() => ({draft:{text:''},setDraft(){},ready:true,storageError:''}),'@/components/forum/ForumCard':{__esModule:true,default:() => React.createElement('p',null,'Cleanup card'),Author:() => null}});
  const html=renderToStaticMarkup(React.createElement(Detail));
  assert.match(html,/Cleanup card/); assert.doesNotMatch(html,/Cached comment|Kirim komentar|Tambahkan penjelasan|id="komentar"/);
});
