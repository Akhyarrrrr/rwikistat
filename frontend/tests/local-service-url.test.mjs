import test from 'node:test';
import assert from 'node:assert/strict';
import { localServiceUrl } from '../lib/local-service-url.mjs';
test('rejects historical public service endpoints even when supplied through local environment overrides', () => {
  assert.throws(() => localServiceUrl('https://old-service.example.com'), /layanan lokal/);
  assert.throws(() => localServiceUrl('http://172.32.1.1:8080'), /layanan lokal/);
  assert.throws(() => localServiceUrl('http://10.public.example.com'), /layanan lokal/);
});
test('accepts localhost and LAN services used by the emulator setup', () => {
  assert.equal(localServiceUrl('http://localhost:8080/'), 'http://localhost:8080');
  assert.equal(localServiceUrl('http://192.168.1.10:9099'), 'http://192.168.1.10:9099');
  assert.equal(localServiceUrl('http://172.16.0.2:8080'), 'http://172.16.0.2:8080');
});
