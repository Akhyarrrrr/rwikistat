import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { client, lastMailLink, makeAdmin, PASSWORD, signUp, startApp } from './helpers.ts';

let app: Awaited<ReturnType<typeof startApp>>;
before(async () => { app = await startApp(); });
after(() => app.close());

test('an unverified account cannot sign in until the email link is opened', async () => {
  const c = client(app.url);
  const email = 'baru@example.com';
  const signUp = await c.call('POST', '/api/auth/sign-up/email', { json: { email, password: PASSWORD, name: 'Baru' } });
  assert.equal(signUp.status, 200);

  const early = await c.call('POST', '/api/auth/sign-in/email', { json: { email, password: PASSWORD } });
  assert.equal(early.status, 403);

  await c.request('GET', lastMailLink(email));
  const signIn = await c.call('POST', '/api/auth/sign-in/email', { json: { email, password: PASSWORD } });
  assert.equal(signIn.status, 200);

  const me = await c.call('GET', '/api/me');
  assert.equal(me.status, 200);
  assert.equal(me.body.email, email);
  assert.equal(me.body.role, 'user');
});

test('API routes need a session', async () => {
  const me = await client(app.url).call('GET', '/api/me');
  assert.equal(me.status, 401);
  assert.equal(me.body.error, 'Silakan masuk terlebih dahulu.');
});

test('only admins can use the admin endpoints', async () => {
  const c = await signUp(app.url, 'calon-admin@example.com');
  const denied = await c.call('GET', '/api/auth/admin/list-users');
  assert.equal(denied.status, 403);

  await makeAdmin('calon-admin@example.com');
  const allowed = await c.call('GET', '/api/auth/admin/list-users');
  assert.equal(allowed.status, 200);
  assert.ok(allowed.body.users.length >= 1);
});

test('unknown routes answer with a JSON 404', async () => {
  const response = await client(app.url).call('GET', '/api/tidak-ada');
  assert.equal(response.status, 404);
  assert.equal(response.body.error, 'Alamat tidak ditemukan.');
});
