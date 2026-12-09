import test from 'node:test';
import assert from 'node:assert/strict';
import { createCompilerSession, mountCompilerSession } from '../lib/compiler-session.mjs';

function setup() {
  const removed = [];
  const session = createCompilerSession(async id => { removed.push(id); });
  session.activate();
  return { session, removed };
}

test('browser cache preserves pending work and a restored page can run again', async () => {
  const { session, removed } = setup();
  const target = new EventTarget();
  const unmount = mountCompilerSession(session, target);
  const ticket = await session.begin();
  const cached = new Event('pagehide');
  Object.defineProperty(cached, 'persisted', { value: true });
  target.dispatchEvent(cached);
  assert.equal(session.isCurrent(ticket), true);
  assert.equal(await session.accept(ticket, 'cached-result'), true);
  const next = await session.begin();
  assert.equal(session.isCurrent(next), true);
  assert.deepEqual(removed, ['cached-result']);
  await session.accept(next, 'new-result');
  unmount();
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(session.isCurrent(next), false);
  assert.deepEqual(removed, ['cached-result', 'new-result']);
});

test('leaving without browser cache releases the result and rejects late work', async () => {
  const { session, removed } = setup();
  const target = new EventTarget();
  const unmount = mountCompilerSession(session, target);
  const ticket = await session.begin();
  await session.accept(ticket, 'leaving-result');
  target.dispatchEvent(new Event('pagehide'));
  await new Promise(resolve => setImmediate(resolve));
  assert.equal(session.isCurrent(ticket), false);
  assert.deepEqual(removed, ['leaving-result']);
  unmount();
});

test('deletes a graph response that arrives after the compiler unmounts', async () => {
  const { session, removed } = setup();
  const ticket = await session.begin();
  await session.dispose();
  assert.equal(await session.accept(ticket, 'late-shiny'), false);
  assert.deepEqual(removed, ['late-shiny']);
  assert.equal(session.isCurrent(ticket), false);
});

test('switching output mode discards the pending graph without displaying it', async () => {
  const { session, removed } = setup();
  const ticket = await session.begin();
  await session.close();
  assert.equal(await session.accept(ticket, 'previous-mode'), false);
  assert.deepEqual(removed, ['previous-mode']);
});

test('a late prior request cannot replace the result of a newer run', async () => {
  const { session, removed } = setup();
  const first = await session.begin();
  const second = await session.begin();
  assert.equal(await session.accept(second, 'current-plot'), true);
  assert.equal(await session.accept(first, 'obsolete-shiny'), false);
  assert.deepEqual(removed, ['obsolete-shiny']);
  await session.close();
  assert.deepEqual(removed, ['obsolete-shiny', 'current-plot']);
});

test('remounting the compiler does not revive an old pending request', async () => {
  const { session, removed } = setup();
  const old = await session.begin();
  await session.dispose();
  session.activate();
  assert.equal(await session.accept(old, 'old-route'), false);
  assert.deepEqual(removed, ['old-route']);
});

test('a new run releases its displayed session before requesting another', async () => {
  const { session, removed } = setup();
  const first = await session.begin();
  await session.accept(first, 'displayed-shiny');
  await session.begin();
  assert.deepEqual(removed, ['displayed-shiny']);
});

for (const status of [404, 410]) {
  test(`a session that expired with HTTP ${status} does not block the next run`, async () => {
    const session = createCompilerSession(async () => { throw Object.assign(new Error('Sesi kedaluwarsa.'), { status }); });
    session.activate();
    const old = await session.begin();
    await session.accept(old, 'expired-plot');
    const next = await session.begin();
    assert.equal(session.isCurrent(next), true);
    assert.equal(await session.accept(next, 'new-plot'), true);
    await session.close();
  });

  test(`a stale response whose session already expired with HTTP ${status} is safely discarded`, async () => {
    const session = createCompilerSession(async () => { throw Object.assign(new Error('Sesi kedaluwarsa.'), { status }); });
    session.activate();
    const ticket = await session.begin();
    await session.dispose();
    assert.equal(await session.accept(ticket, 'late-expired'), false);
  });
}

test('real cleanup failures stay visible and keep the session available for retry', async () => {
  let attempts = 0;
  const session = createCompilerSession(async () => {
    attempts++;
    if (attempts === 1) throw Object.assign(new Error('API belum tersedia.'), { status: 503 });
  });
  session.activate();
  const ticket = await session.begin();
  await session.accept(ticket, 'live-shiny');
  await assert.rejects(() => session.begin(), { status: 503 });
  await session.close();
  assert.equal(attempts, 2);
});
