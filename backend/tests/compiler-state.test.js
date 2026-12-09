const { test } = require('node:test');
const assert = require('node:assert/strict');
const { SessionRegistry, validateCode } = require('../src/compiler');
const { EventEmitter } = require('node:events');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

test('reject empty/oversized code before starting an R job', () => {
  assert.throws(() => validateCode('  '), /Kode R/);
  assert.throws(() => validateCode('x'.repeat(100001)), /100/);
  assert.equal(validateCode('print(1 + 1)'), 'print(1 + 1)');
});

test('two running sessions fill capacity; completed plot releases capacity', () => {
  const sessions = new SessionRegistry({ limit: 2 });
  const first = sessions.reserve('alice');
  sessions.reserve('bob');
  assert.throws(() => sessions.reserve('carol'), (e) => e.status === 429);
  sessions.finish(first.id, { image: Buffer.from('plot') });
  assert.doesNotThrow(() => sessions.reserve('carol'));
  assert.equal(sessions.owned(first.id, 'alice').image.toString(), 'plot');
  assert.throws(() => sessions.owned(first.id, 'bob'), (e) => e.status === 403);
});

test('expired result cannot be retrieved and cleanup receives only owned session', async () => {
  let now = 0;
  const removed = [];
  const sessions = new SessionRegistry({ ttl: 100, now: () => now, onRemove: async (s) => removed.push(s.id) });
  const session = sessions.reserve('alice');
  now = 101;
  assert.throws(() => sessions.owned(session.id, 'alice'), (e) => e.status === 410);
  await sessions.sweep();
  assert.deepEqual(removed, [session.id]);
  assert.equal(sessions.activeCount, 0);
});

test('closing sessions retain capacity until idempotent cleanup completes', async () => {
  let finishCleanup;
  let calls = 0;
  const sessions = new SessionRegistry({ onRemove: () => {
    calls++;
    return new Promise(resolve => { finishCleanup = resolve; });
  } });
  const first = sessions.reserve('alice');
  sessions.reserve('bob');
  const removal = sessions.remove(first.id);
  const repeated = sessions.remove(first.id);
  await Promise.resolve();
  assert.equal(calls, 1);
  assert.throws(() => sessions.valid(first.id), e => e.status === 410);
  assert.throws(() => sessions.reserve('carol'), e => e.status === 429);
  finishCleanup();
  await Promise.all([removal, repeated]);
  assert.equal(sessions.activeCount, 1);
  assert.doesNotThrow(() => sessions.reserve('carol'));
});

test('failed cleanup keeps its reservation and the sweeper retries it', async () => {
  let attempts = 0;
  const sessions = new SessionRegistry({ limit: 1, onRemove: async () => {
    if (++attempts === 1) throw new Error('Docker busy');
  } });
  const first = sessions.reserve('alice');
  await assert.rejects(sessions.remove(first.id), /Docker busy/);
  assert.equal(sessions.activeCount, 1);
  assert.throws(() => sessions.reserve('bob'), e => e.status === 429);
  assert.throws(() => sessions.valid(first.id), e => e.status === 410);
  await sessions.sweep();
  assert.equal(attempts, 2);
  assert.equal(sessions.activeCount, 0);
});

test('Shiny exit during or after readiness releases its slot and closes sockets', async () => {
  const children = [];
  const childProcess = {
    execFile: (_cmd, args, _options, callback) => callback(null, args[0] === 'port' ? '127.0.0.1:12345' : '', ''),
    spawn: () => {
      const child = new EventEmitter();
      child.stdout = new EventEmitter(); child.stderr = new EventEmitter(); child.stdin = new EventEmitter();
      child.exitCode = null;
      child.kill = () => { child.exitCode = 0; };
      child.stdin.end = () => setImmediate(() => child.stderr.emit('data', Buffer.from('Listening on http://0.0.0.0:3838')));
      children.push(child);
      return child;
    },
  };
  childProcess.execFile[require('node:util').promisify.custom] = async (_cmd, args) => ({ stdout: args[0] === 'port' ? '127.0.0.1:12345' : '', stderr: '' });
  const source = fs.readFileSync(path.join(__dirname, '../src/compiler.js'), 'utf8');
  let tunnelsClosed = 0;
  let exitDuringReadiness = false;
  const sandbox = { module: { exports: {} }, require: (name) => name === 'node:child_process' ? childProcess : name === './runtime-tunnel' ? { openTunnel: async () => ({ port: 12345, close: async () => { tunnelsClosed++; } }) } : require(name), Buffer, process, setTimeout, setInterval, clearInterval, fetch: async () => {
    if (exitDuringReadiness) { const child = children.at(-1); child.exitCode = 0; child.emit('close', 0); }
    return { ok: true };
  }, AbortSignal };
  vm.runInNewContext(source + '\nmodule.exports.probe = { registry, runCode };', sandbox);
  const { registry, runCode } = sandbox.module.exports.probe;
  const first = await runCode('library(shiny)', 'alice', 'graph');
  await runCode('library(shiny)', 'bob', 'graph');
  let socketClosed = false;
  first.sockets.add({ destroy: () => { socketClosed = true; } });
  children[0].exitCode = 0;
  children[0].emit('close', 0);
  await new Promise((resolve) => setImmediate(resolve));
  assert.equal(registry.activeCount, 1);
  assert.equal(socketClosed, true);
  assert.equal(tunnelsClosed, 1);
  exitDuringReadiness = true;
  await assert.rejects(runCode('library(shiny)', 'carol', 'graph'), (e) => e.status === 422);
  assert.equal(registry.activeCount, 1);
  assert.equal(tunnelsClosed, 2);
  await sandbox.module.exports.closeCompiler();
});
