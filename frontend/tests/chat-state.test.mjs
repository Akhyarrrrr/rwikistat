import test from 'node:test';
import assert from 'node:assert/strict';
import { canSendChat } from '../components/community/chat-state.mjs';

test('chat cannot send until history and draft restoration finish', () => {
  const ready = { loading: false, busy: false, ready: true, signedIn: true, message: 'Jelaskan mean.' };
  assert.equal(canSendChat(ready), true);
  assert.equal(canSendChat({ ...ready, loading: true }), false);
  assert.equal(canSendChat({ ...ready, ready: false }), false);
  assert.equal(canSendChat({ ...ready, busy: true }), false);
  assert.equal(canSendChat({ ...ready, signedIn: false }), false);
  assert.equal(canSendChat({ ...ready, message: ' \n ' }), false);
});
