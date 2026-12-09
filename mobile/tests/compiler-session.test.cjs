const test=require('node:test');
const assert=require('node:assert/strict');
let createCompilerSession;
test.before(async()=>{({createCompilerSession}=await import('../lib/compilerSession.ts'));});

test('a result arriving after leaving the route is cleaned up without becoming current',async()=>{
  const removed=[];const session=createCompilerSession(async id=>removed.push(id));session.activate();
  const ticket=await session.begin();await session.dispose();
  assert.equal(await session.accept(ticket,'late-result'),false);
  assert.deepEqual(removed,['late-result']);
});
test('replacing output closes the previous R process before accepting the new one',async()=>{
  const removed=[];const session=createCompilerSession(async id=>removed.push(id));session.activate();
  const first=await session.begin();assert.equal(await session.accept(first,'first'),true);
  const second=await session.begin();assert.deepEqual(removed,['first']);
  assert.equal(await session.accept(second,'second'),true);await session.close();
  assert.deepEqual(removed,['first','second']);
});
test('cleanup failure retains the session for retry and blocks replacement',async()=>{
  let fail=true;const removed=[];const session=createCompilerSession(async id=>{removed.push(id);if(fail)throw new Error('offline');});session.activate();
  await session.accept(await session.begin(),'active');
  await assert.rejects(session.begin(),/offline/);
  fail=false;await session.close();assert.deepEqual(removed,['active','active']);
});
test('already expired sessions can be closed and replaced',async()=>{
  const session=createCompilerSession(async()=>{throw Object.assign(new Error('expired'),{status:410});});session.activate();
  await session.accept(await session.begin(),'expired');await session.close();
  assert.equal(await session.accept(await session.begin(),null),true);
});
test('a newer execution invalidates older execution results',async()=>{
  const removed=[];const session=createCompilerSession(async id=>removed.push(id));session.activate();
  const first=await session.begin();const second=await session.begin();
  assert.equal(await session.accept(first,'old'),false);assert.equal(await session.accept(second,'new'),true);
  await session.dispose();assert.deepEqual(removed,['old','new']);
});

test('returning while cleanup is pending waits and retains a failed session for retry',async()=>{
  const removed=[];let rejectRemoval;
  const session=createCompilerSession(async id=>{removed.push(id);if(removed.length===1)await new Promise((_resolve,reject)=>{rejectRemoval=reject;});});
  session.activate();await session.accept(await session.begin(),'first');
  const leaving=session.dispose();session.activate();const starting=session.begin();
  const failedLeaving=assert.rejects(leaving,/offline/);const failedStarting=assert.rejects(starting,/offline/);
  rejectRemoval(new Error('offline'));await Promise.all([failedLeaving,failedStarting]);
  await session.close();assert.deepEqual(removed,['first','first']);
});

test('a successful in-flight cleanup is shared before a returned screen can run again',async()=>{
  const removed=[];let finishRemoval;
  const session=createCompilerSession(async id=>{removed.push(id);await new Promise(resolve=>{finishRemoval=resolve;});});
  session.activate();await session.accept(await session.begin(),'first');
  const leaving=session.dispose();session.activate();let ready=false;const starting=session.begin().then(ticket=>{ready=true;return ticket;});
  await Promise.resolve();assert.equal(ready,false);assert.deepEqual(removed,['first']);
  finishRemoval();await leaving;assert.equal(await session.accept(await starting,null),true);assert.equal(ready,true);
});
