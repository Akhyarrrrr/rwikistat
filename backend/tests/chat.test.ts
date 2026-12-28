import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { client, signUp, startApp } from './helpers.ts';

// Replace Gemini with a stub; every other request goes through the real fetch.
const realFetch = globalThis.fetch;
let geminiResponse = () => Response.json({ candidates: [{ content: { parts: [{ text: 'Jawaban tutor' }] } }] });
let lastGeminiBody = '';
globalThis.fetch = async (input, init) => {
  if (!String(input).includes('generativelanguage.googleapis.com')) return realFetch(input, init);
  lastGeminiBody = String(init?.body);
  return geminiResponse();
};

let app: Awaited<ReturnType<typeof startApp>>;
before(async () => { app = await startApp(); });
after(() => app.close());

const ask = (c: Awaited<ReturnType<typeof signUp>>, json: object) => c.call('POST', '/api/chat', { json });

test('a question and its answer are stored, with chapter context sent to Gemini', async () => {
  const c = await signUp(app.url, 'tanya@example.com');
  const chapter = (await c.call('GET', '/api/chapters/bab-04')).body;
  const answer = await ask(c, { message: 'Apa itu median?', chapter: 'bab-04', section: chapter.sections[1].id });
  assert.equal(answer.status, 200);
  assert.equal(answer.body.reply.content, 'Jawaban tutor');
  assert.deepEqual(answer.body.quota, { limit: 2, used: 1, remaining: 1 });
  assert.match(lastGeminiBody, /Bab 4/);
  assert.match(lastGeminiBody, new RegExp(chapter.sections[1].title));

  const history = await c.call('GET', '/api/chat');
  assert.deepEqual(history.body.map((m: { role: string }) => m.role), ['user', 'model']);
});

test('the daily quota is enforced', async () => {
  const c = await signUp(app.url, 'kuota@example.com');
  assert.equal((await ask(c, { message: '1' })).status, 200);
  assert.equal((await ask(c, { message: '2' })).status, 200);
  const third = await ask(c, { message: '3' });
  assert.equal(third.status, 429);
  assert.match(third.body.error, /^Kuota tutor hari ini habis/);
});

test('parallel questions cannot exceed the quota', async () => {
  const c = await signUp(app.url, 'paralel@example.com');
  const results = await Promise.all([1, 2, 3].map((n) => ask(c, { message: `soal ${n}` })));
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 200, 429]);
});

test('a failed answer does not use up the quota', async () => {
  const c = await signUp(app.url, 'gagal@example.com');
  geminiResponse = () => new Response('down', { status: 500 });
  try {
    const failed = await ask(c, { message: 'Halo?' });
    assert.equal(failed.status, 502);
  } finally {
    geminiResponse = () => Response.json({ candidates: [{ content: { parts: [{ text: 'Jawaban tutor' }] } }] });
  }
  assert.equal((await c.call('GET', '/api/chat/quota')).body.used, 0);
  assert.deepEqual((await c.call('GET', '/api/chat')).body, []);
});

test('clearing the history keeps the quota used', async () => {
  const c = await signUp(app.url, 'hapus@example.com');
  await ask(c, { message: 'Halo' });
  assert.equal((await c.call('DELETE', '/api/chat')).status, 204);
  assert.deepEqual((await c.call('GET', '/api/chat')).body, []);
  assert.equal((await c.call('GET', '/api/chat/quota')).body.used, 1);
});

test('the tutor needs a session', async () => {
  assert.equal((await client(app.url).call('POST', '/api/chat', { json: { message: 'Halo' } })).status, 401);
});
