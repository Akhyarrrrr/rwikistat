const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const { createRequire } = require('node:module');
const React = require('react');
const { renderToStaticMarkup } = require('react-dom/server');
const ts = require('typescript');

function card(account, states = []) {
  let slot = 0;
  const filename = require.resolve('../components/forum/ForumCard.tsx'), localRequire = createRequire(filename), module = {exports:{}};
  const element = tag => function Host({children,selectable,...props}) { return React.createElement(tag,props,children); };
  const mocks = {react:{...React,useState:initial => React.useState(states[slot++] ?? initial)},'react-native':{Alert:{alert(){}},Text:element('span'),View:element('div')},'expo-router':{useRouter:() => ({push(){}})},'@/context/authContext':{useAuth:() => ({user:account})},'@/lib/api':{mediaUrl:value => value},'@/lib/forum':{dateLabel:() => ''},'./ReactionBar':() => React.createElement('span',null,'Normal reactions'),'../ui':{Button:({title,busy}) => React.createElement('button',{disabled:busy},title),Notice:({message}) => React.createElement('p',null,message),RemoteImage:() => React.createElement('img',{src:'/private.png'}),s:{}}};
  const code = ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
  new Function('require','module','exports',code)(name => Object.hasOwn(mocks,name) ? mocks[name] : localRequire(name),module,module.exports);
  return module.exports.default;
}
test('pending mobile cards show cleanup retry without opening content, media, or reactions', () => {
  const post = {id:'pending',data:{uid:'owner',title:'Cleanup retry',topics:'Hidden body',images:['/private.png'],deleting:true,cleanupNotice:'Penghapusan belum selesai.'},user:{displayName:'Owner'}};
  for (const account of [{uid:'owner',role:'member'},{uid:'admin',role:'admin'}]) {
    const html = renderToStaticMarkup(React.createElement(card(account),{post,onDeleted(){}}));
    assert.match(html,/Cleanup retry/); assert.match(html,/Penghapusan belum selesai/); assert.match(html,/Coba hapus kembali/);
    assert.doesNotMatch(html,/Hidden body|Normal reactions|<img |<button>Cleanup retry/);
  }
});

test('pending mobile retry keeps its cleanup error visible while busy', () => {
  const post = {id:'pending',data:{uid:'owner',title:'Cleanup retry',deleting:true},user:{}};
  const html = renderToStaticMarkup(React.createElement(card({uid:'owner'},['Storage unavailable',true,false]),{post,onDeleted(){}}));
  assert.match(html,/disabled=""/); assert.match(html,/Menghapus/); assert.match(html,/Storage unavailable/);
});

test('a cached mobile detail hides comments and its composer once deletion starts', () => {
  const filename=require.resolve('../app/Detail/detailForum.tsx'),localRequire=createRequire(filename),module={exports:{}};
  const wrapper=({children}) => React.createElement('div',null,children);let resourceSlot=0;
  const resources=[{data:{id:'pending',data:{title:'Cleanup retry'},user:{}}},{data:[{id:'comment',data:{text:'Cached comment'},user:{}}]}];
  const mocks={react:{...React,useState:initial => React.useState(initial===false?true:initial)},'react-native':{Text:wrapper,View:wrapper},'expo-router':{useLocalSearchParams:() => ({id:'pending'}),useRouter:() => ({replace(){}})},'@/context/authContext':{useAuth:() => ({user:{uid:'owner'}})},'@/lib/api':{},'@/lib/forum':{dateLabel:() => ''},'@/lib/learning':{draftKey:() => 'draft'},'@/lib/useResource':{useResource:() => resources[resourceSlot++]},'@/lib/useDraft':{useDraft:() => ({value:{text:''},ready:true})},'@/components/forum/ForumCard':() => React.createElement('p',null,'Cleanup card'),'@/components/ui':{Page:wrapper,AccountGate:wrapper,Button:({title}) => React.createElement('button',null,title),Field:({label}) => React.createElement('label',null,label),Notice:() => null,Loading:() => null,s:{}}};
  const code=ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}}).outputText;
  new Function('require','module','exports',code)(name => Object.hasOwn(mocks,name)?mocks[name]:localRequire(name),module,module.exports);
  const html=renderToStaticMarkup(React.createElement(module.exports.default));
  assert.match(html,/Cleanup card/); assert.doesNotMatch(html,/Cached comment|Kirim komentar|Tulis komentar|Komentar/);
});
