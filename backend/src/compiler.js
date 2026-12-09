const { spawn, execFile } = require('node:child_process');
const { promisify } = require('node:util');
const { randomBytes } = require('node:crypto');
const { openTunnel } = require('./runtime-tunnel');
const exec = promisify(execFile);
const error = (status, message) => Object.assign(new Error(message), { status });
const LIMIT = 100000;
const JOB_TIMEOUT = 30000;
const SESSION_TTL = 15 * 60 * 1000;

function validateCode(code) {
  if (typeof code !== 'string' || !code.trim()) throw error(400, 'Kode R harus diisi.');
  if (code.length > LIMIT) throw error(400, 'Kode R maksimal 100.000 karakter.');
  return code;
}

class SessionRegistry {
  constructor({ limit = 2, ttl = SESSION_TTL, now = Date.now, onRemove = async () => {} } = {}) {
    this.limit = limit;
    this.ttl = ttl;
    this.now = now;
    this.onRemove = onRemove;
    this.sessions = new Map();
  }
  get activeCount() { return [...this.sessions.values()].filter((s) => s.active).length; }
  reserve(uid) {
    if (this.activeCount >= this.limit) throw error(429, 'Dua proses R sedang berjalan. Tutup hasil Shiny atau coba lagi.');
    const id = randomBytes(32).toString('hex');
    const session = { id, uid, active: true, expiresAt: this.now() + this.ttl };
    this.sessions.set(id, session);
    return session;
  }
  valid(id) {
    const session = this.sessions.get(id);
    if (!session) throw error(404, 'Hasil R tidak ditemukan.');
    if (session.closing || session.expiresAt <= this.now()) throw error(410, 'Sesi R kedaluwarsa atau sedang ditutup. Jalankan kode kembali.');
    return session;
  }
  owned(id, uid) {
    const session = this.valid(id);
    if (session.uid !== uid) throw error(403, 'Hasil R ini milik pengguna lain.');
    return session;
  }
  finish(id, result = {}) { Object.assign(this.valid(id), result, { active: false }); }
  async remove(id) {
    const session = this.sessions.get(id);
    if (!session) return;
    if (session.removal) return session.removal;
    session.closing = true;
    session.removal = Promise.resolve().then(async () => {
      if (session.sockets) for (const socket of session.sockets) socket.destroy();
      await this.onRemove(session);
      this.sessions.delete(id);
    }).catch(e => { session.removal = null; throw e; });
    return session.removal;
  }
  async sweep() {
    await Promise.all([...this.sessions.values()].filter((s) => s.closing || s.expiresAt <= this.now()).map((s) => this.remove(s.id)));
  }
}

async function removeContainer(session) {
  if (session.tunnel) await session.tunnel.close();
  if (session.container) {
    try { await exec('docker', ['rm', '-f', session.container], { timeout: 5000, windowsHide: true }); }
    catch (e) {
      if (!/No such container/i.test(e.stderr || '')) throw error(503, 'Container R belum selesai ditutup. Coba lagi setelah Docker siap.');
    }
  }
  if (session.child && session.child.exitCode === null) session.child.kill();
}
const registry = new SessionRegistry({ onRemove: removeContainer });
const sweepTimer = setInterval(() => registry.sweep().catch(() => {}), 10000);
sweepTimer.unref();

function parseOutput(output, stderr = '') {
  const images = [], tables = [];
  const consoleOutput = output.replace(/RWIKISTAT_(PNG|TABLE):([A-Za-z0-9+/=]+)\s*/g, (_, kind, encoded) => {
    const data = Buffer.from(encoded, 'base64');
    if (kind === 'PNG') {
      if (!data.subarray(0, 8).equals(Buffer.from('89504e470d0a1a0a', 'hex'))) throw error(422, 'Keluaran grafik tidak valid.');
      images.push(data);
    } else {
      let table;
      try { table = JSON.parse(data.toString()); } catch { throw error(422, 'Keluaran tabel tidak valid.'); }
      if (!Array.isArray(table.columns) || !table.columns.every(c => typeof c === 'string') || !Array.isArray(table.rows) || !table.rows.every(row => Array.isArray(row) && row.length === table.columns.length && row.every(v => v === null || typeof v === 'string' || typeof v === 'number' || typeof v === 'boolean'))) throw error(422, 'Keluaran tabel tidak valid.');
      tables.push({ ...table, title: typeof table.title === 'string' ? table.title : 'Hasil R', rows: table.rows.map(row => row.map(value => typeof value === 'boolean' ? (value ? 'TRUE' : 'FALSE') : value)) });
    }
    return '';
  });
  return { output: (consoleOutput + stderr).trim(), images, tables };
}

async function runCode(code, uid, mode) {
  validateCode(code);
  await registry.sweep();
  const session = registry.reserve(uid);
  session.container = `rwikistat-r-${session.id.slice(0, 16)}`;
  session.sockets = new Set();
  const args = ['run', '-i', '--name', session.container, '--label', 'rwikistat.runtime=true', '--label', `rwikistat.owner=${process.env.RWIKISTAT_RUNTIME_OWNER || `api-${process.pid}`}`,
    '--read-only', '--tmpfs', '/tmp:rw,noexec,nosuid,size=128m', '--user', '1000:1000',
    '--cap-drop=ALL', '--security-opt', 'no-new-privileges', '--memory', '768m', '--cpus', '1', '--pids-limit', '128',
    '--env', 'HOME=/tmp', '--env', 'TMPDIR=/tmp'];
  args.push('--network', 'none');
  args.push('rwikistat-r-local:dev', mode);
  let output = '', stderr = '', exitCode = null, finished = false, spawnError;
  const child = spawn('docker', args, { windowsHide: true });
  session.child = child;
  const append = (current, chunk) => (current + chunk.toString()).slice(-2 * 1024 * 1024);
  child.stdout.on('data', (chunk) => { output = append(output, chunk); });
  child.stderr.on('data', (chunk) => { stderr = append(stderr, chunk); });
  const removeExitedShiny = () => {
    if (session.kind === 'shiny') registry.remove(session.id).catch(() => {});
  };
  child.on('error', (e) => { spawnError = e; finished = true; removeExitedShiny(); });
  child.on('close', (code) => { exitCode = code; finished = true; removeExitedShiny(); });
  child.stdin.on('error', () => {});
  child.stdin.end(code);
  const started = Date.now();
  try {
    while (Date.now() - started < JOB_TIMEOUT) {
      if (spawnError) throw error(503, 'Docker R belum tersedia. Jalankan npm run services.');
      if (finished) {
        const parsed = parseOutput(output, stderr);
        const combined = parsed.output;
        if (exitCode !== 0) throw error(422, combined || `Proses R berhenti dengan kode ${exitCode}.`);
        if (mode === 'text') {
          await registry.remove(session.id);
          return { output: combined };
        }
        if (!parsed.images.length) {
          if (mode !== 'auto') throw error(422, 'Kode tidak menghasilkan grafik atau aplikasi Shiny.');
          await registry.remove(session.id);
          return { output: combined, tables: parsed.tables };
        }
        await removeContainer(session);
        registry.finish(session.id, { image: parsed.images[0], images: parsed.images, tables: parsed.tables, output: combined });
        return session;
      }
      if (mode !== 'text' && /Listening on/.test(stderr + output)) {
        // Docker exec forwards only Shiny's loopback socket; R keeps network=none.
        if (!session.tunnel) session.tunnel = await openTunnel(session.container);
        if (session.tunnel) {
          try {
            const ready = await fetch(`http://127.0.0.1:${session.tunnel.port}/`, { signal: AbortSignal.timeout(2000) });
            if (ready.ok && !finished && !spawnError) { session.kind = 'shiny'; return session; }
          } catch {}
        }
      }
      await new Promise((resolve) => setTimeout(resolve, 150));
    }
    throw error(504, 'Eksekusi R melewati batas 30 detik.');
  } catch (e) {
    await registry.remove(session.id);
    throw e;
  }
}

async function getPlot(id, uid, index=0) {
  const session = registry.owned(id, uid);
  if (!session.image) throw error(400, 'Sesi ini bukan grafik PNG yang dapat disimpan.');
  if(!Number.isInteger(index)||index<0||!(session.images||[session.image])[index])throw error(400,'Nomor grafik tidak tersedia pada sesi ini.');
  return (session.images||[session.image])[index];
}

function registerCompiler(app) {
  const { requireAuth, asyncRoute } = require('./middleware');
  const { createProxyMiddleware } = require('http-proxy-middleware');
  const runtimeProxy = createProxyMiddleware({
    router: (req) => req.rwikistatTarget, changeOrigin: true, ws: false,
    on: { error: (_err, _req, response) => { if (response.writeHead) response.writeHead(502).end('Sesi Shiny berhenti.'); else response.destroy(); } },
  });
  app.post('/api/compiler', requireAuth, asyncRoute(async (req, res) => {
    const result = await runCode(req.body.code, req.user.uid, 'text');
    res.type('text/plain').send(result.output);
  }));
  const graph = asyncRoute(async (req, res) => {
    const session = await runCode(req.body.code, req.user.uid, 'graph');
    const base = `${req.protocol}://${req.get('host')}`;
    res.json({ success: true, link: `${base}/runtime/${session.id}/`, sessionId: session.id, image: Boolean(session.image) });
  });
  app.post('/api/compiler/newshiny', requireAuth, graph);
  app.post('/api/compiler/newshiny-web', requireAuth, graph);
  app.delete('/api/compiler/sessions/:id', requireAuth, asyncRoute(async (req, res) => {
    registry.owned(req.params.id, req.user.uid);
    await registry.remove(req.params.id);
    res.json({ message: 'Sesi R ditutup.' });
  }));
  app.use('/runtime/:id', (req, res, next) => {
    try {
      const session = registry.valid(req.params.id);
      res.set('Referrer-Policy', 'no-referrer');
      res.set('Cache-Control', 'no-store');
      if (session.image) {
        if (req.path === '/plot.png') return res.type('image/png').send(session.image);
        const plot = req.path.match(/^\/plot-(\d+)\.png$/);
        if (plot && session.images?.[Number(plot[1])]) return res.type('image/png').send(session.images[Number(plot[1])]);
        if (req.path !== '/') return res.sendStatus(404);
        return res.type('html').send('<!doctype html><html><meta name="viewport" content="width=device-width,initial-scale=1"><title>Grafik R</title><style>body{margin:0;background:white}img{max-width:100%;height:auto}</style><img src="plot.png" alt="Grafik hasil R"></html>');
      }
      if (session.kind !== 'shiny') throw error(503, 'Sesi Shiny belum siap.');
      req.rwikistatTarget = `http://127.0.0.1:${session.tunnel.port}`;
      return runtimeProxy(req, res, next);
    } catch (e) { return next(e); }
  });
  app.locals.compilerUpgrade = (req, socket, head) => {
    const match = req.url.match(/^\/runtime\/([a-f0-9]{64})(\/.*)$/);
    if (!match) return socket.destroy();
    try {
      const session = registry.valid(match[1]);
      if (session.kind !== 'shiny') return socket.destroy();
      session.sockets.add(socket);
      socket.on('close', () => session.sockets.delete(socket));
      req.url = match[2];
      req.rwikistatTarget = `http://127.0.0.1:${session.tunnel.port}`;
      runtimeProxy.upgrade(req, socket, head);
    } catch { socket.destroy(); }
  };
}

async function closeCompiler() {
  clearInterval(sweepTimer);
  await Promise.all([...registry.sessions.keys()].map((id) => registry.remove(id)));
}
module.exports = { registerCompiler, closeCompiler, getPlot, validateCode, SessionRegistry, runCode, parseOutput };
