import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { db } from '../src/db.ts';
import { posts } from '../src/schema.ts';
import { makeAdmin, signUp, startApp, type Client } from './helpers.ts';
import { imageForm, pngBytes, uploadExists } from './images.ts';

let app: Awaited<ReturnType<typeof startApp>>;
before(async () => { app = await startApp(); });
after(() => app.close());

async function idOf(c: Client): Promise<string> {
  return (await c.call('GET', '/api/me')).body.id;
}

function newPost(c: Client, title: string, body = 'Isi pertanyaan', chapter?: string) {
  return c.call('POST', '/api/posts', { json: { title, body, chapter } });
}

test('lists posts newest first, ten per page', async () => {
  const c = await signUp(app.url, 'halaman@example.com');
  const authorId = await idOf(c);
  await db.insert(posts).values(Array.from({ length: 12 }, (_, i) => ({ authorId, title: `Halaman ${i}`, body: 'isi' })));

  const first = await c.call('GET', `/api/posts?author=${authorId}`);
  assert.equal(first.body.items.length, 10);
  assert.equal(first.body.totalPages, 2);
  assert.equal(first.body.items[0].title, 'Halaman 11');
  const second = await c.call('GET', `/api/posts?author=${authorId}&page=2`);
  assert.deepEqual(second.body.items.map((p: { title: string }) => p.title), ['Halaman 1', 'Halaman 0']);
});

test('search treats % literally, and posts filter by chapter', async () => {
  const c = await signUp(app.url, 'cari@example.com');
  await newPost(c, 'Nilai 50% dari data', 'isi', 'bab-04');
  await newPost(c, 'Nilai 500 dari data');

  const search = await c.call('GET', `/api/posts?q=${encodeURIComponent('50%')}`);
  assert.deepEqual(search.body.items.map((p: { title: string }) => p.title), ['Nilai 50% dari data']);
  const byChapter = await c.call('GET', '/api/posts?chapter=bab-04');
  assert.ok(byChapter.body.items.every((p: { chapter: string }) => p.chapter === 'bab-04'));
  assert.equal(byChapter.body.items.length, 1);
});

test('a post needs a title, a body, and an existing chapter', async () => {
  const c = await signUp(app.url, 'validasi@example.com');
  assert.equal((await newPost(c, '', 'isi')).status, 400);
  assert.equal((await newPost(c, 'Judul', '')).status, 400);
  const badChapter = await newPost(c, 'Judul', 'isi', 'bab-99');
  assert.equal(badChapter.body.error, 'Bab tidak ditemukan.');
});

test('likes and bookmarks are idempotent', async () => {
  const c = await signUp(app.url, 'suka@example.com');
  const post = (await newPost(c, 'Suka')).body;

  await c.call('PUT', `/api/posts/${post.id}/like`);
  const liked = await c.call('PUT', `/api/posts/${post.id}/like`);
  assert.equal(liked.body.likeCount, 1);
  assert.equal(liked.body.liked, true);
  const unliked = await c.call('DELETE', `/api/posts/${post.id}/like`);
  assert.equal(unliked.body.likeCount, 0);

  await c.call('PUT', `/api/posts/${post.id}/bookmark`);
  const saved = await c.call('GET', '/api/me/bookmarks');
  assert.deepEqual(saved.body.items.map((p: { id: number }) => p.id), [post.id]);
  assert.equal(saved.body.items[0].bookmarked, true);
});

test('comments can be added and only removed by their author or an admin', async () => {
  const owner = await signUp(app.url, 'komen-a@example.com');
  const other = await signUp(app.url, 'komen-b@example.com');
  const post = (await newPost(owner, 'Komentar')).body;

  const comment = await other.call('POST', `/api/posts/${post.id}/comments`, { json: { body: 'Coba pakai mean()' } });
  assert.equal(comment.status, 201);
  assert.equal(comment.body.author.name, 'Mahasiswa Uji');
  assert.equal((await owner.call('GET', `/api/posts/${post.id}`)).body.commentCount, 1);

  assert.equal((await owner.call('DELETE', `/api/comments/${comment.body.id}`)).status, 403);
  assert.equal((await other.call('DELETE', `/api/comments/${comment.body.id}`)).status, 204);
  assert.deepEqual((await owner.call('GET', `/api/posts/${post.id}/comments`)).body, []);
});

test('only the author or an admin can delete a post, and its images go with it', async () => {
  const author = await signUp(app.url, 'penulis@example.com');
  const stranger = await signUp(app.url, 'orang-lain@example.com');
  const moderator = await signUp(app.url, 'moderator@example.com');
  await makeAdmin('moderator@example.com');

  const form = imageForm({ title: 'Dengan gambar', body: 'Lihat grafik' }, 'images', [{ bytes: pngBytes, name: 'grafik.png' }]);
  const post = await author.call('POST', '/api/posts', { form });
  assert.equal(post.status, 201);
  assert.equal(post.body.images.length, 1);
  assert.ok(uploadExists(post.body.images[0]));

  assert.equal((await stranger.call('DELETE', `/api/posts/${post.body.id}`)).status, 403);
  assert.equal((await moderator.call('DELETE', `/api/posts/${post.body.id}`)).status, 204);
  assert.equal(uploadExists(post.body.images[0]), false);
  assert.equal((await author.call('GET', `/api/posts/${post.body.id}`)).status, 404);
});

test('an invalid image rejects the whole post and stores nothing', async () => {
  const c = await signUp(app.url, 'gambar-palsu@example.com');
  const form = imageForm({ title: 'Palsu', body: 'isi' }, 'images', [
    { bytes: pngBytes, name: 'asli.png' },
    { bytes: Buffer.from('bukan gambar'), name: 'palsu.jpg' },
  ]);
  assert.equal((await c.call('POST', '/api/posts', { form })).status, 400);
  assert.equal((await c.call('GET', `/api/posts?author=${await idOf(c)}`)).body.items.length, 0);
});

test('a banned user is signed out and cannot post', async () => {
  const user = await signUp(app.url, 'diblokir@example.com');
  const moderator = await signUp(app.url, 'admin-blokir@example.com');
  await makeAdmin('admin-blokir@example.com');

  const ban = await moderator.call('POST', '/api/auth/admin/ban-user', { json: { userId: await idOf(user) } });
  assert.equal(ban.status, 200);
  assert.equal((await newPost(user, 'Spam')).status, 401);
});

test('posting is limited to ten per hour', async () => {
  const c = await signUp(app.url, 'rajin@example.com');
  for (let i = 0; i < 10; i++) assert.equal((await newPost(c, `Pertanyaan ${i}`)).status, 201);
  const limited = await newPost(c, 'Pertanyaan 11');
  assert.equal(limited.status, 429);
  assert.match(limited.body.error, /Batas 10 postingan per jam/);
});
