import assert from 'node:assert/strict';
import { readdirSync } from 'node:fs';
import path from 'node:path';
import { after, before, test } from 'node:test';
import { env } from '../src/env.ts';
import { signUp, startApp } from './helpers.ts';
import { imageForm, pngBytes, uploadExists } from './images.ts';

let app: Awaited<ReturnType<typeof startApp>>;
before(async () => { app = await startApp(); });
after(() => app.close());

const avatarFiles = () => {
  try { return readdirSync(path.join(env.uploadDir, 'avatars')); } catch { return []; }
};

test('profile fields are validated and saved', async () => {
  const c = await signUp(app.url, 'profil@example.com');
  const updated = await c.call('PATCH', '/api/me', { json: { name: 'Nama Baru', nim: '2208107010001', institution: 'USK' } });
  assert.equal(updated.status, 200);
  assert.equal(updated.body.name, 'Nama Baru');
  assert.equal(updated.body.nim, '2208107010001');

  assert.equal((await c.call('PATCH', '/api/me', { json: { name: 'A' } })).status, 400);
  const badNim = await c.call('PATCH', '/api/me', { json: { nim: '22ab' } });
  assert.equal(badNim.status, 400);
  assert.equal(badNim.body.error, 'NIM hanya boleh berisi angka.');

  const cleared = await c.call('PATCH', '/api/me', { json: { institution: '' } });
  assert.equal(cleared.body.institution, null);
});

test('avatar accepts only real images and replaces the old file', async () => {
  const c = await signUp(app.url, 'avatar@example.com');
  const before = avatarFiles().length;
  const fake = await c.call('POST', '/api/me/avatar', { form: imageForm({}, 'avatar', [{ bytes: Buffer.from('bukan gambar'), name: 'foto.png' }]) });
  assert.equal(fake.status, 400);
  assert.equal(avatarFiles().length, before);

  const first = await c.call('POST', '/api/me/avatar', { form: imageForm({}, 'avatar', [{ bytes: pngBytes, name: 'a.png' }]) });
  assert.equal(first.status, 200);
  assert.match(first.body.image, /^\/uploads\/avatars\/[\w-]+\.png$/);
  assert.ok(uploadExists(first.body.image));

  const second = await c.call('POST', '/api/me/avatar', { form: imageForm({}, 'avatar', [{ bytes: pngBytes, name: 'b.png' }]) });
  assert.ok(uploadExists(second.body.image));
  assert.equal(uploadExists(first.body.image), false);

  const served = await c.request('GET', second.body.image);
  assert.equal(served.status, 200);
});

test('the image field cannot be set to another upload, so no one else\'s file can be deleted', async () => {
  const owner = await signUp(app.url, 'pemilik-foto@example.com');
  const victim = (await owner.call('POST', '/api/me/avatar', { form: imageForm({}, 'avatar', [{ bytes: pngBytes, name: 'v.png' }]) })).body.image;
  // Sign-up accepts an `image` field, so an attacker can start out pointing at someone else's file.
  const attacker = await signUp(app.url, 'penyerang@example.com', 'Penyerang', { image: victim });

  const hijack = await attacker.call('POST', '/api/auth/update-user', { json: { image: victim } });
  assert.equal(hijack.status, 404);
  await attacker.call('POST', '/api/me/avatar', { form: imageForm({}, 'avatar', [{ bytes: pngBytes, name: 'a.png' }]) });
  assert.ok(uploadExists(victim));
});

test('public profile shows name and post count only', async () => {
  const c = await signUp(app.url, 'publik@example.com', 'Publik');
  const me = (await c.call('GET', '/api/me')).body;
  const { status, body } = await c.call('GET', `/api/users/${me.id}`);
  assert.equal(status, 200);
  assert.deepEqual(body, { id: me.id, name: 'Publik', image: null, role: 'user', postCount: 0 });
});
