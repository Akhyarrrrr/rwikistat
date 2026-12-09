import fs from 'node:fs';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';
import { spawn, execFileSync } from 'node:child_process';
import { removeRuntimeContainers } from './runtime-cleanup.mjs';
const runtimeOwner = `runner-${process.pid}-${Date.now()}`;
const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const local = path.join(root, '.local');
fs.mkdirSync(local, { recursive: true });
const windows = process.platform === 'win32';
const npm = windows ? 'npm.cmd' : 'npm';
const action = process.argv[2];
function run(command, args, options = {}) {
  return new Promise((resolve, reject) => {
    const child = spawn(command, args, { cwd: root, stdio: 'inherit', windowsHide: true, shell: command === npm && windows, ...options });
    child.on('error', reject);
    child.on('exit', (code) => code === 0 ? resolve() : reject(new Error(`${command} ${args.join(' ')} exited ${code}`)));
  });
}
function lanHost() {
  if (process.env.RWIKISTAT_LAN_HOST) return process.env.RWIKISTAT_LAN_HOST;
  const interfaces = Object.entries(os.networkInterfaces())
    .filter(([name]) => !/vEthernet|WSL|Docker|VirtualBox|VMware|Tailscale|VPN|WireGuard|TAP|TUNNEL|ZeroTier/i.test(name))
    .sort(([a], [b]) => Number(/Wi-?Fi|Wireless|Ethernet/i.test(b)) - Number(/Wi-?Fi|Wireless|Ethernet/i.test(a)));
  return interfaces.flatMap(([, addresses]) => addresses || []).find((a) => a.family === 'IPv4' && !a.internal && /^(192\.168\.|10\.|172\.(1[6-9]|2\d|3[01])\.)/.test(a.address))?.address || '127.0.0.1';
}
function updateEnv(relative, values) {
  const file = path.join(root, relative);
  const original = fs.existsSync(file) ? fs.readFileSync(file, 'utf8') : '';
  const keys = new Set(Object.keys(values));
  const kept = original.split(/\r?\n/).filter((line) => !keys.has(line.split('=')[0].trim()) && line.trim());
  fs.writeFileSync(file, [...kept, ...Object.entries(values).map(([key, value]) => `${key}=${value}`), ''].join('\n'));
}
function configure() {
  const host = lanHost();
  for (const directory of ['backend', 'frontend', 'mobile']) {
    const legacy = path.join(root, directory, '.env');
    if (fs.existsSync(legacy)) {
      const archive = path.join(local, 'legacy-env');
      fs.mkdirSync(archive, { recursive: true });
      fs.renameSync(legacy, path.join(archive, `${directory}-${Date.now()}.env.disabled`));
    }
  }
  updateEnv('frontend/.env.local', { NEXT_PUBLIC_API_URL: 'http://localhost:8080', NEXT_PUBLIC_AUTH_EMULATOR_HOST: 'localhost:9099' });
  updateEnv('mobile/.env.local', { EXPO_PUBLIC_API_URL: `http://${host}:8080`, EXPO_PUBLIC_AUTH_EMULATOR_HOST: `${host}:9099` });
  const backendEnv = path.join(root, 'backend/.env.local');
  if (!fs.existsSync(backendEnv)) fs.writeFileSync(backendEnv, '# New local credentials only; never use the old .env.\nGEMINI_API_KEY=\nGEMINI_MODEL=gemini-3.5-flash-lite\n');
  console.log(`Local config ready. iPhone API: http://${host}:8080; Auth: ${host}:9099`);
}
async function waitFor(url, timeout = 180000) {
  const started = Date.now();
  while (Date.now() - started < timeout) {
    try { const response = await fetch(url, { signal: AbortSignal.timeout(2000) }); if (response.ok) return; } catch {}
    await new Promise((resolve) => setTimeout(resolve, 1000));
  }
  throw new Error(`Service not ready: ${url}`);
}
async function services() {
  await run('docker', ['compose', 'up', '-d', '--build', 'firebase']);
  await run('docker', ['compose', '--profile', 'build', 'build', 'r-runtime']);
  await waitFor('http://127.0.0.1:4000');
}
const ownedChildren = [];
function spawnApp(directory, args) {
  const child = spawn(npm, ['--prefix', directory, 'run', ...args], { cwd: root, stdio: 'inherit', windowsHide: true, shell: windows, env: { ...process.env, RWIKISTAT_RUNTIME_OWNER: runtimeOwner } });
  ownedChildren.push(child);
  return child;
}
function startMobile() {
  process.env.REACT_NATIVE_PACKAGER_HOSTNAME = lanHost();
  console.log('Expo tunnel only tunnels Metro, not the API. iPhone must reach the laptop LAN.');
  return spawnApp('mobile', ['start', '--', '--go', '--lan', '--port', '8081']);
}
function creationTime(pid) {
  if (!windows) { try { process.kill(pid, 0); return String(pid); } catch { return null; } }
  try { return execFileSync('powershell.exe', ['-NoProfile', '-Command', `(Get-Process -Id ${Number(pid)} -ErrorAction Stop).StartTime.ToUniversalTime().Ticks`], { encoding: 'utf8', windowsHide: true, stdio: ['ignore', 'pipe', 'ignore'] }).trim(); } catch { return null; }
}
const processFile = path.join(local, 'processes.json');
function lockProcesses() {
  const lock = path.join(local, 'processes.lock');
  let handle;
  try {
    handle = fs.openSync(lock, 'wx');
    fs.writeFileSync(handle, JSON.stringify({ pid: process.pid, action, directory: root }));
  }
  catch (error) {
    if (handle !== undefined) { fs.closeSync(handle); fs.unlinkSync(lock); }
    if (error.code === 'EEXIST') throw new Error(`Catatan proses sedang dipakai. Coba lagi; jika launcher berhenti paksa, periksa ${lock}.`);
    throw error;
  }
  return () => { fs.closeSync(handle); fs.unlinkSync(lock); };
}
function readProcesses() {
  return fs.existsSync(processFile) ? JSON.parse(fs.readFileSync(processFile, 'utf8')) : {};
}
function writeProcesses(state) {
  const temporary = `${processFile}.${process.pid}.tmp`;
  fs.writeFileSync(temporary, JSON.stringify(state));
  fs.renameSync(temporary, processFile);
}
function isLive(entry) {
  return Number.isInteger(entry?.pid) && entry.pid > 0 && entry.creationTime && creationTime(entry.pid) === entry.creationTime;
}
function runtimeOwners(entry) {
  return [...new Set([...(entry?.runtimeOwners || []), entry?.runtimeOwner].filter(Boolean))];
}
function recordProcess() {
  const unlock = lockProcesses();
  try {
    const state = readProcesses();
    const roles = { dev: ['api', 'web'], api: ['api'], web: ['web'], preview: ['web'], mobile: ['mobile'] };
    for (const [existingAction, entry] of Object.entries(state)) {
      const overlaps = (roles[existingAction] || []).some(role => roles[action].includes(role));
      if (entry.directory === root && overlaps && isLive(entry)) throw new Error(`Launcher ${existingAction} masih aktif (PID ${entry.pid}). Gunakan proses itu atau hentikan dahulu.`);
    }
    const started = creationTime(process.pid);
    if (!started) throw new Error('Identitas proses launcher tidak dapat diverifikasi.');
    const previous = state[action]?.directory === root ? runtimeOwners(state[action]) : [];
    state[action] = { pid: process.pid, creationTime: started, directory: root, runtimeOwner, runtimeOwners: [...new Set([...previous, runtimeOwner])] };
    writeProcesses(state);
  } finally { unlock(); }
}
function killOwned(pid) {
  if (windows) { try { execFileSync('taskkill.exe', ['/PID', String(pid), '/T', '/F'], { stdio: 'ignore', windowsHide: true }); } catch {} }
  else { try { process.kill(pid, 'SIGTERM'); } catch {} }
}
async function stop() {
  const unlock = lockProcesses();
  try {
    const state = readProcesses();
    const owned = Object.entries(state).filter(([, entry]) => entry.directory === root);
    for (const [, entry] of owned) {
      if (entry.pid !== process.pid && isLive(entry)) killOwned(entry.pid);
    }
    for (const owner of new Set(owned.flatMap(([, entry]) => runtimeOwners(entry)))) await removeRuntimeContainers(owner);
    await run('docker', ['compose', 'stop', 'firebase']);
    for (const [key] of owned) delete state[key];
    writeProcesses(state);
  } finally { unlock(); }
}
async function doctor() {
  console.log(`Node ${process.version}; LAN ${lanHost()}; project demo-rwikistat`);
  await run('docker', ['version', '--format', '{{.Server.Version}}']);
  let ready = true;
  for (const [name, url] of [['emulators', 'http://127.0.0.1:4000'], ['API', 'http://127.0.0.1:8080/health'], ['web', 'http://localhost:3000']]) {
    try { const response = await fetch(url, { signal: AbortSignal.timeout(4000) }); console.log(`${name}: ${response.status}`); if (!response.ok) ready = false; }
    catch { console.log(`${name}: unavailable`); ready = false; }
  }
  const file = path.join(root, 'backend/.env.local');
  console.log(`New Gemini key: ${fs.existsSync(file) && /^GEMINI_API_KEY=\S+/m.test(fs.readFileSync(file, 'utf8')) ? 'configured (value hidden)' : 'missing; real chatbot QA pending'}`);
  if (!ready) process.exitCode = 1;
}
try {
  if (action === 'config') configure();
  else if (action === 'setup') { configure(); for (const directory of ['backend', 'frontend', 'mobile']) await run(npm, ['--prefix', directory, 'ci']); await services(); await run(npm, ['--prefix', 'backend', 'run', 'seed:local']); }
  else if (action === 'services') await services();
  else if (action === 'doctor') await doctor();
  else if (action === 'stop') await stop();
  else if (['dev', 'api', 'web', 'mobile', 'preview'].includes(action)) {
    recordProcess();
    configure();
    let stopping = false;
    const shutdown = async () => {
      if (stopping) return;
      stopping = true;
      for (const child of ownedChildren) killOwned(child.pid);
      try { if (action === 'api' || action === 'dev') await removeRuntimeContainers(runtimeOwner); }
      catch (error) { console.error(`Runtime cleanup failed: ${error.message}. Run npm run stop.`); process.exitCode = 1; }
      process.exit(process.exitCode || 0);
    };
    process.on('SIGINT', shutdown);
    process.on('SIGTERM', shutdown);
    if (action === 'dev') { await services(); spawnApp('backend', ['start']); await waitFor('http://127.0.0.1:8080/health'); spawnApp('frontend', ['dev', '--', '--hostname', '0.0.0.0']); }
    else if (action === 'api') spawnApp('backend', ['start']);
    else if (action === 'web') spawnApp('frontend', ['dev', '--', '--hostname', '0.0.0.0']);
    else if (action === 'preview') spawnApp('frontend', ['start', '--', '--hostname', '0.0.0.0']);
    else startMobile();
  } else if (action === 'verify') {
    await run(npm, ['--prefix', 'backend', 'test']);
    await run(process.execPath, ['--test', 'scripts/*.test.mjs']);
    for (const directory of ['frontend', 'mobile']) for (const check of ['typecheck', 'lint']) await run(npm, ['--prefix', directory, 'run', check]);
    await run(npm, ['--prefix', 'frontend', 'run', 'build']);
  } else throw new Error(`Unknown action ${action}`);
} catch (error) { console.error(error.message); process.exitCode = 1; }
