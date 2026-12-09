const test = require('node:test');
const assert = require('node:assert/strict');
const { generateReply, reviewedContext, userContent, chatContents } = require('../src/chat');
test('lesson context requires explicit review and accepts only bounded selected fields',()=>{
  assert.equal(reviewedContext({userMessage:'Halo'}),null);
  assert.throws(()=>reviewedContext({context:{code:'mean(1:5)'}}),e=>e.status===400);
  assert.throws(()=>reviewedContext({contextReviewed:true,context:{code:'x'.repeat(20001)}}),e=>e.status===400);
  assert.throws(()=>reviewedContext({contextReviewed:true,context:[]}),e=>e.status===400);
  const context=reviewedContext({contextReviewed:true,context:{lessonId:'lesson-04-center',code:' mean(1:5) ',uid:'other-person'}});
  assert.deepEqual(context,{lessonId:'lesson-04-center',code:'mean(1:5)'});
  assert.match(userContent('Jelaskan',context),/mean\(1:5\)/);
  assert.doesNotMatch(userContent('Jelaskan',null),/lesson-04-center/);
});
test('conversation replay omits older context attachments and includes only the latest reviewed context',()=>{
  const previous=[{message:'Pertanyaan lama',response:'Jawaban lama',context:{code:'private_old_code <- 1',lessonId:'old-lesson'}}];
  const latest=chatContents(previous,'Pertanyaan baru',{lessonId:'new-lesson'});
  assert.equal(latest.length,3);
  assert.doesNotMatch(JSON.stringify(latest),/private_old_code|old-lesson/);
  assert.match(JSON.stringify(latest),/Pertanyaan lama|Jawaban lama|new-lesson/);
});
test('Gemini missing key never calls a provider or returns a fake response',async () => {
  await assert.rejects(generateReply([],{ key:'',fetch:() => assert.fail('network request') }),{ status:503 });
});
test('Gemini quota and missing model surface bounded actionable errors',async () => {
  await assert.rejects(generateReply([],{ key:'dummy-test-key',fetch:async () => ({ status:429,ok:false }) }),{ status:429 });
  await assert.rejects(generateReply([],{ key:'dummy-test-key',fetch:async () => ({ status:404,ok:false }) }),{ status:503 });
});
test('Gemini timeout is surfaced; successful content uses configured model and server-side header',async () => {
  await assert.rejects(generateReply([],{ key:'dummy-test-key',fetch:async () => { throw Object.assign(new Error('timeout'),{ name:'TimeoutError' }); } }),{ status:504 });
  const reply = await generateReply([{ role:'user',parts:[{ text:'mean(1:5)' }] }],{ key:'dummy-test-key',fetch:async (url,options) => {
    assert.match(url,/generateContent$/); assert.equal(options.headers['x-goog-api-key'],'dummy-test-key'); assert.ok(options.signal);
    return { status:200,ok:true,json:async () => ({ candidates:[{ content:{ parts:[{ text:'3' }] } }] }) };
  } });
  assert.equal(reply,'3');
});
