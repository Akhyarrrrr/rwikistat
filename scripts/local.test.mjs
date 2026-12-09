import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import vm from 'node:vm';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { EventEmitter } from 'node:events';

const source = fs.readFileSync(new URL('./local.mjs', import.meta.url), 'utf8').replace(/\r\n/g, '\n');

// Execute the real launcher functions, replacing only OS process/Docker effects.
function fixture(t, action = 'api', options = {}) {
  const root = fs.mkdtempSync(path.join(os.tmpdir(), 'rwikistat-launcher-test-'));
  t.after(() => {
    assert.equal(path.dirname(root), os.tmpdir());
    assert.ok(path.basename(root).startsWith('rwikistat-launcher-test-'));
    fs.rmSync(root, { recursive: true, force: true });
  });
  const live = new Map([[1000, 'current-start'], [44, 'original-start']]);
  const killed = [], owners = [], commands = [], launches = [];
  const sandbox = {
    fs, path, os: options.interfaces ? { ...os, networkInterfaces: () => options.interfaces } : os, fileURLToPath, console, setTimeout,
    process: { pid: 1000, platform: 'win32', argv: ['node', 'local.mjs', action], env: {} },
    spawn(command, args, options) {
      commands.push([command, ...args]);
      launches.push({ command, args, options });
      const child = new EventEmitter();
      queueMicrotask(() => child.emit('exit', 0));
      return child;
    },
    execFileSync(command, args) {
      if (command === 'powershell.exe') {
        const pid = Number(args.at(-1).match(/-Id (\d+)/)?.[1]);
        if (!live.has(pid)) throw new Error('Process not found');
        return live.get(pid);
      }
      if (command === 'taskkill.exe') { killed.push(Number(args[1])); return ''; }
      commands.push([command, ...args]);
      return 'foreign-container';
    },
    async removeRuntimeContainers(owner) {
      owners.push(owner);
      if (options.cleanupError) throw new Error('Docker unavailable');
    },
    module: { exports: {} },
  };
  const definitions = source.slice(0, source.indexOf("\ntry {\n  if (action === 'config')"))
    .replace(/^import .*;\r?\n/gm, '')
    .replaceAll('import.meta.url', JSON.stringify(pathToFileURL(path.join(root, 'scripts/local.mjs')).href));
  vm.runInNewContext(`${definitions}\nmodule.exports = { recordProcess, stop, lanHost, startMobile };`, sandbox);
  const file = path.join(root, '.local/processes.json');
  return {
    root, live, killed, owners, commands, launches, ...sandbox.module.exports,
    write: (state) => fs.writeFileSync(file, JSON.stringify(state)),
    read: () => JSON.parse(fs.readFileSync(file, 'utf8')),
    entry: (extra = {}) => ({ pid: 44, creationTime: 'original-start', directory: root, runtimeOwner: 'original-owner', ...extra }),
  };
}

test('duplicate API launcher rejects before replacing the live PID', t => {
  const f = fixture(t);
  const original = { api: f.entry() };
  f.write(original);
  assert.throws(() => f.recordProcess(), /aktif|running/i);
  assert.deepEqual(f.read(), original);
});

test('LAN discovery prefers physical WiFi over VPN addresses despite enumeration order', t => {
  const address = value => [{ address:value, family:'IPv4', internal:false }];
  const f = fixture(t, 'mobile', { interfaces: {
    'Local Area Connection':address('10.8.0.139'),
    'OpenVPN Connect DCO Adapter':address('10.9.0.2'),
    WiFi:address('192.168.1.11'),
    'vEthernet (WSL)':address('172.23.0.1'),
  } });
  assert.equal(f.lanHost(), '192.168.1.11');
});

test('Expo advertises the selected physical LAN address on the QR port', t => {
  const f = fixture(t, 'mobile', { interfaces: {
    'OpenVPN Connect': [{ address: '10.8.0.139', family: 'IPv4', internal: false }],
    WiFi: [{ address: '192.168.1.11', family: 'IPv4', internal: false }],
  } });
  f.startMobile();
  const launch = f.launches[0];
  assert.equal(launch.options.env.REACT_NATIVE_PACKAGER_HOSTNAME, '192.168.1.11');
  assert.deepEqual(Array.from(launch.args), ['--prefix', 'mobile', 'run', 'start', '--', '--go', '--lan', '--port', '8081']);
});

test('combined dev and alternate web launchers cannot claim the same service', t => {
  for (const [requested, existing] of [['dev', 'api'], ['api', 'dev'], ['dev', 'web'], ['web', 'dev'], ['dev', 'preview'], ['preview', 'dev'], ['web', 'preview'], ['preview', 'web'], ['mobile', 'mobile']]) {
    const f = fixture(t, requested);
    f.write({ [existing]: f.entry() });
    assert.throws(() => f.recordProcess(), /aktif|running/i, `${requested} conflicts with ${existing}`);
    assert.equal(f.read()[existing].pid, 44);
  }
});

test('independent launchers retain each other and stale identities do not block startup', t => {
  const f = fixture(t);
  f.write({ mobile: f.entry(), api: f.entry({ pid: 55, creationTime: 'old-start', runtimeOwner: 'stale-owner' }) });
  f.recordProcess();
  assert.equal(f.read().mobile.pid, 44);
  assert.equal(f.read().api.pid, 1000);
});

test('exclusive state lock prevents a competing read-modify-write from losing PIDs', t => {
  const f = fixture(t);
  const original = { mobile: f.entry() };
  f.write(original);
  fs.writeFileSync(path.join(f.root, '.local/processes.lock'), 'another writer');
  assert.throws(() => f.recordProcess(), /lock|dipakai|sibuk/i);
  assert.deepEqual(f.read(), original);
});

test('stop cleans only owners in this workspace including dead launchers, preserving foreign records', async t => {
  const f = fixture(t, 'stop');
  const foreign = f.entry({ directory: path.join(f.root, 'other-workspace'), runtimeOwner: 'foreign-owner' });
  f.write({ api: f.entry(), mobile: f.entry({ pid: 55, runtimeOwner: 'dead-owner' }), foreign });
  await f.stop();
  assert.deepEqual(f.killed, [44]);
  assert.deepEqual(f.owners.sort(), ['dead-owner', 'original-owner']);
  assert.deepEqual(f.read(), { foreign });
  assert.deepEqual(f.commands, [['docker', 'compose', 'stop', 'firebase']]);
});

test('failed runtime cleanup retains owner records for a later stop retry', async t => {
  const f = fixture(t, 'stop', { cleanupError: true });
  const original = { api: f.entry() };
  f.write(original);
  await assert.rejects(f.stop(), /Docker unavailable/);
  assert.deepEqual(f.read(), original);
  assert.equal(fs.existsSync(path.join(f.root, '.local/processes.lock')), false);
});

test('replacing a dead launcher keeps its runtime owner available to stop', async t => {
  const f = fixture(t);
  f.write({ api: f.entry({ pid: 55, creationTime: 'old-start', runtimeOwner: 'stale-owner' }) });
  f.recordProcess();
  await f.stop();
  assert.ok(f.owners.includes('stale-owner'));
  assert.equal(f.owners.length, 2);
});
