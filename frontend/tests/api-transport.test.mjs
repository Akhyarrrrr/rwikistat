import test from 'node:test';
import assert from 'node:assert/strict';
import http from 'node:http';
import { createAuthenticatedFetch } from '../lib/api-transport.mjs';

// A real HTTP boundary catches stale/missing bearer tokens and accidental cloud requests.
test('refreshes the bearer token for every request and preserves multipart boundaries', async (t) => {
  const server = http.createServer((req, res) => {
    res.setHeader('Content-Type', 'application/json');
    res.end(JSON.stringify({ authorization: req.headers.authorization, type: req.headers['content-type'] }));
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  let sequence = 0;
  const request = createAuthenticatedFetch({ baseUrl: `http://127.0.0.1:${server.address().port}`, getToken: async () => `token-${++sequence}` });
  const first = await (await request('/api/user')).json();
  assert.equal(first.authorization, 'Bearer token-1');
  const form = new FormData();
  form.append('title', 'Diskusi');
  const second = await (await request('/api/forum', { method: 'POST', body: form, headers: { Authorization: 'Bearer stale' } })).json();
  assert.equal(second.authorization, 'Bearer token-2');
  assert.match(second.type, /^multipart\/form-data; boundary=/);
});

test('refuses requests outside the configured API before sending credentials', async () => {
  const request = createAuthenticatedFetch({ baseUrl: 'http://localhost:8080', getToken: async () => 'private' });
  await assert.rejects(() => request('https://old-cloud.invalid/api/user'), /API lokal/);
});

test('surfaces backend error details for failed requests', async () => {
  const request = createAuthenticatedFetch({ baseUrl: 'http://localhost:8080', getToken: async () => 'valid', fetchImpl: async () => new Response(JSON.stringify({ error: 'Akses admin diperlukan.' }), { status: 403 }) });
  await assert.rejects(() => request('/api/user'), /Akses admin diperlukan/);
});

test('preserves the HTTP status so callers can handle expired resources separately', async () => {
  for (const status of [404, 410, 503]) {
    const request = createAuthenticatedFetch({ baseUrl: 'http://localhost:8080', getToken: async () => 'valid', fetchImpl: async () => new Response(JSON.stringify({ error: 'Sesi tidak tersedia.' }), { status }) });
    await assert.rejects(() => request('/api/compiler/sessions/expired'), { status, message: 'Sesi tidak tersedia.' });
  }
});
