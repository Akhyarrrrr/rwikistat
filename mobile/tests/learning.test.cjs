const test=require('node:test');
const assert=require('node:assert/strict');
let learning;
test.before(async()=>{learning=await import('../lib/learning.ts');});

const fields=[{name:'values',label:'Data',type:'numbers',min:-100,max:100},{name:'level',label:'Tingkat',type:'number',min:0,max:1},{name:'alternative',label:'Hipotesis',type:'select',options:[{value:'two.sided',label:'Dua arah'}]}];
test('guided forms preserve typed values and accept comma, whitespace, semicolon and trailing separators',()=>{
  assert.deepEqual(learning.practiceInputs(fields,{values:'1, 2\n-3;4.5, ',level:'0.95',alternative:'two.sided'}),{values:[1,2,-3,4.5],level:.95,alternative:'two.sided'});
  assert.deepEqual(learning.inputText({values:[1,2],level:.95}),{values:'1, 2',level:'0.95'});
});
test('guided forms reject invalid numeric values and selections instead of converting them to zero',()=>{
  const base={values:'1 2',level:'.95',alternative:'two.sided'};
  for(const values of ['',', ; ','1 Infinity','NaN','101'])assert.throws(()=>learning.practiceInputs(fields,{...base,values}));
  assert.throws(()=>learning.practiceInputs(fields,{...base,level:''}));
  assert.throws(()=>learning.practiceInputs(fields,{...base,alternative:'unknown'}));
  assert.throws(()=>learning.practiceInputs([{name:'values',label:'Data',type:'numbers'}],{values:Array(5001).fill(1).join(' ')}),/5.000/);
});
test('draft identity separates account, lesson, revision and guest data',()=>{
  const keys=[learning.draftKey('one','lesson/a',1),learning.draftKey('two','lesson/a',1),learning.draftKey('one','lesson/a',2),learning.draftKey('one','lesson/b',1),learning.draftKey(undefined,'lesson/a',1)];
  assert.equal(new Set(keys).size,5);
  assert.match(keys[0],/lesson%2Fa/);
});
test('corrupt stored drafts cannot replace text, field maps or attachment arrays with invalid types',()=>{
  const initial={message:'',inputs:{x:'1'},images:[],codeMode:false};
  assert.deepEqual(learning.restoreDraft(initial,{message:42,inputs:{x:[],evil:'injected'},images:['file:///photo.jpg',42],codeMode:true,unknown:'ignored'}),{message:'',inputs:{x:'1'},images:['file:///photo.jpg'],codeMode:true});
  assert.deepEqual(learning.restoreDraft(initial,null),initial);
});
test('login return paths remain inside mobile routes and retain explicitly prepared AI context',()=>{
  assert.equal(learning.safeReturnPath('/main/Chatbot?context=%7B%7D'),'/main/Chatbot?context=%7B%7D');
  assert.equal(learning.safeReturnPath('/Detail/lesson/bab4-deskriptif'),'/Detail/lesson/bab4-deskriptif');
  for(const value of ['https://example.com','//example.com','/auth','/mainly/fake'])assert.equal(learning.safeReturnPath(value),'/main/Materi');
});
test('AI context contains only reviewed known nonblank string fields',()=>{
  assert.deepEqual(learning.cleanContext({lessonId:' bab4 ',question:'  ',code:'mean(x)',error:42,secret:'not a context field'}),{lessonId:'bab4',code:'mean(x)'});
});
test('all forum views use the same canonical comment and reaction counters',()=>{
  assert.deepEqual(learning.forumCounts({data:{likes:3,bookmarks:['a','b'],commentsCount:4},commentsCount:0,commentCount:9}),{likes:3,bookmarks:2,comments:0});
  assert.deepEqual(learning.forumCounts({data:{},commentCount:2}),{likes:0,bookmarks:0,comments:2});
});
