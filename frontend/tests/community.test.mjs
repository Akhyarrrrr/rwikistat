import test from 'node:test';
import assert from 'node:assert/strict';
import { byId, reactionUpdate, validateImages } from '../components/forum/model.mjs';
import { reviewedContext, contextLimits } from '../components/community/reviewed-context.mjs';

const post = { id: 'post', data: { likes: 2, likedBy: ['a', 'b'], bookmarks: ['a'] }, commentCount: 3 };
test('forum reactions update canonical counts once and retain the original snapshot', () => {
  const liked = reactionUpdate(post, 'c', 'like', true);
  assert.equal(liked.data.likes, 3);
  assert.equal(reactionUpdate(liked, 'c', 'like', true).data.likes, 3);
  assert.equal(reactionUpdate(liked, 'c', 'like', false).data.likes, 2);
  assert.equal(post.data.likes, 2);
  assert.deepEqual(reactionUpdate(post, 'a', 'bookmark', false).data.bookmarks, []);
  assert.equal(reactionUpdate(post, 'a', 'bookmark', false).data.likes, 2);
  assert.equal(byId([post, liked]).post, liked);
});
test('forum attachments enforce count, type and size before upload', () => {
  const image = { type: 'image/png', size: 1024 };
  assert.equal(validateImages([image]), '');
  assert.match(validateImages(Array(4).fill(image)), /3/);
  assert.match(validateImages([{ type: 'image/svg+xml', size: 1024 }]), /PNG/);
  assert.match(validateImages([{ ...image, size: 5 * 1024 * 1024 + 1 }]), /5 MB/);
});
test('reviewed AI context sends only selected nonempty allowlisted fields', () => {
  assert.deepEqual(reviewedContext({ lessonId: ' lesson-1 ', code: 'private code', error: '', unexpected: 'hidden' }, { lessonId: true, code: false, error: true, unexpected: true }), { context: { lessonId: 'lesson-1' }, contextReviewed: true });
  assert.deepEqual(reviewedContext({ code: 'private' }, { code: false }), {});
});
test('oversized AI context is rejected with no silent truncation', () => {
  const code = 'x'.repeat(contextLimits.code + 1);
  assert.throws(() => reviewedContext({ code }, { code: true }), /20000/);
  assert.equal(code.length, 20001);
  assert.deepEqual(reviewedContext({ code }, { code: false }), {});
});
