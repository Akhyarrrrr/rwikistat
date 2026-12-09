const { test, before, after } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs/promises');
const path = require('node:path');
const { createApp } = require('../src/app');
const { closeCompiler } = require('../src/compiler');
const { seed, accounts, password } = require('../seed/local');
const { firestore } = require('../src/firebase');
let server, base, token, otherToken, closeListeners;
async function login(nim) {
  const response = await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/accounts:signInWithPassword?key=demo-key', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ email: `${nim}@example.com`, password, returnSecureToken: true }),
  });
  assert.equal(response.status, 200, 'dummy emulator login succeeds');
  return (await response.json()).idToken;
}
async function request(endpoint, body, method = 'POST', idToken = token) {
  return fetch(`${base}${endpoint}`, { method, headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${idToken}` }, ...(body === undefined ? {} : { body: JSON.stringify(body) }), signal: AbortSignal.timeout(45000) });
}
before(async () => {
  await seed();
  token = await login(accounts[1].nim);
  otherToken = await login(accounts[2].nim);
  const app = createApp();
  server = app.listen(0, '127.0.0.1');
  await new Promise((resolve) => server.on('listening', resolve));
  server.on('upgrade', app.locals.compilerUpgrade);
  closeListeners = server.listenerCount('close');
  base = `http://127.0.0.1:${server.address().port}`;
});
after(async () => { await closeCompiler(); if (server) await new Promise((resolve) => server.close(resolve)); await firestore.terminate(); });

test('R arithmetic executes and syntax errors return a finite actionable error', async () => {
  const valid = await request('/api/compiler', { code: 'print(1 + 1)' });
  assert.equal(valid.status, 200);
  assert.match(await valid.text(), /\[1\] 2/);
  const invalid = await request('/api/compiler', { code: 'print(' });
  assert.equal(invalid.status, 422);
  assert.match((await invalid.json()).error, /unexpected|tidak/i);
});
test('R jobs cannot inherit API credentials or reach host network', async () => {
  const response = await request('/api/compiler', { code: 'print(unname(Sys.getenv(c("GEMINI_API_KEY", "FIREBASE_AUTH_EMULATOR_HOST")))); options(timeout=2); reachable <- tryCatch({readLines("http://host.docker.internal:8080/health"); TRUE},error=function(e) FALSE); cat(if(reachable) "NETWORK_REACHABLE" else "NETWORK_BLOCKED")' });
  assert.equal(response.status, 200);
  const output = await response.text();
  assert.match(output, /\[1\] "" ""/);
  assert.match(output, /NETWORK_BLOCKED/);
});
test('ordinary R plot renders as PNG and saved history is owner-scoped', async () => {
  const response = await request('/api/compiler/newshiny', { code: 'plot(1:5, (1:5)^2, main="Local regression")' });
  assert.equal(response.status, 200, await response.clone().text());
  const job = await response.json();
  assert.equal(job.image, true);
  const page = await fetch(job.link);
  assert.equal(page.status, 200);
  const image = Buffer.from(await (await fetch(new URL('plot.png', job.link))).arrayBuffer());
  assert.equal(image.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  const forbidden = await request('/api/history', { sessionId: job.sessionId, fileName: 'other-user-graph' }, 'POST', otherToken);
  assert.equal(forbidden.status, 403);
  const name = `integration-${Date.now()}`;
  const saved = await request('/api/history', { sessionId: job.sessionId, fileName: name });
  assert.equal(saved.status, 201, await saved.clone().text());
  const list = await request(`/api/history/${accounts[1].uid}`, undefined, 'GET');
  const record = (await list.json()).find((item) => item.data.fileName === name);
  assert.ok(record, 'saved graph is listed');
  const downloaded = await request(`/api/history/download/${record.id}`, undefined, 'GET');
  assert.equal(downloaded.status, 200);
  assert.deepEqual(Buffer.from(await downloaded.arrayBuffer()), image);
  assert.equal((await request(`/api/history/download/${record.id}`, undefined, 'GET', otherToken)).status, 403);
  await request(`/api/compiler/sessions/${job.sessionId}`, undefined, 'DELETE');
  assert.equal((await fetch(job.link)).status, 404);
  assert.equal((await request(`/api/history/download/${record.id}`, undefined, 'GET')).status, 200, 'saved PNG survives R session removal');
  assert.equal((await request(`/api/history/delete/${record.id}`, undefined, 'DELETE')).status, 200);
});

for (let chapter = 1; chapter <= 10; chapter++) {
  test(`chapter ${chapter} Shiny page, assets, and WebSocket work through the API gateway`, async () => {
    const code = await fs.readFile(path.join(__dirname, '..', 'data', 'code', `codeSample${chapter}.R`), 'utf8');
    const response = await request('/api/compiler/newshiny-web', { code });
    assert.equal(response.status, 200, await response.clone().text());
    const job = await response.json();
    try {
      assert.equal(job.image, false);
      const page = await fetch(job.link);
      assert.equal(page.status, 200);
      const html = await page.text();
      assert.match(html, /shiny/);
      const asset = html.match(/(?:src|href)="([^"#]+\.(?:js|css)(?:\?[^"#]*)?)"/);
      assert.ok(asset, 'Shiny serves script or CSS');
      assert.equal((await fetch(new URL(asset[1], job.link))).status, 200);
      assert.ok(server.listenerCount('close') <= closeListeners + 1, 'repeated Shiny sessions share a single proxy close listener');
      await new Promise((resolve, reject) => {
        const ws = new WebSocket(`${job.link.replace(/^http/, 'ws')}websocket/`);
        const timeout = setTimeout(() => { ws.close(); reject(new Error('Shiny WebSocket timeout')); }, 5000);
        ws.addEventListener('open', () => { clearTimeout(timeout); ws.close(); resolve(); }, { once: true });
        ws.addEventListener('error', () => { clearTimeout(timeout); reject(new Error('Shiny WebSocket failed')); }, { once: true });
      });
    } finally { await request(`/api/compiler/sessions/${job.sessionId}`, undefined, 'DELETE'); }
  });
}
test('Shiny reactive input changes result over proxied WebSocket', async () => {
  const code = 'library(shiny); shinyApp(fluidPage(numericInput("n", "Number", 1), textOutput("result")), function(input, output) { output$result <- renderText(input$n * 2) })';
  const response = await request('/api/compiler/newshiny', { code });
  assert.equal(response.status, 200, await response.clone().text());
  const job = await response.json();
  try {
    await new Promise((resolve, reject) => {
      const ws = new WebSocket(`${job.link.replace(/^http/, 'ws')}websocket/`);
      let phase = 0;
      const timeout = setTimeout(() => { ws.close(); reject(new Error('Shiny reactive update timeout')); }, 8000);
      ws.addEventListener('open', () => ws.send(JSON.stringify({ method: 'init', data: { n: 1, '.clientdata_output_result_hidden': false } })));
      ws.addEventListener('message', ({ data }) => {
        let message; try { message = JSON.parse(String(data)); } catch { return; }
        if (phase === 0 && message.values?.result === '2') {
          phase = 1;
          ws.send(JSON.stringify({ method: 'update', data: { n: 7 } }));
        } else if (phase === 1 && message.values?.result === '14') { clearTimeout(timeout); ws.close(); resolve(); }
      });
      ws.addEventListener('error', () => { clearTimeout(timeout); reject(new Error('Shiny reactive WebSocket failed')); }, { once: true });
    });
  } finally { await request(`/api/compiler/sessions/${job.sessionId}`, undefined, 'DELETE'); }
});

test('two Shiny sessions route independently and enforce the process limit', async () => {
  const jobs=[];
  try {
    for (const label of ['FIRST_SESSION','SECOND_SESSION']) {
      const response=await request('/api/compiler/newshiny',{ code:`library(shiny); shinyApp(fluidPage("${label}"),function(input,output){})` });
      assert.equal(response.status,200,await response.clone().text());
      jobs.push(await response.json());
    }
    assert.match(await (await fetch(jobs[0].link)).text(),/FIRST_SESSION/);
    assert.match(await (await fetch(jobs[1].link)).text(),/SECOND_SESSION/);
    assert.equal((await request('/api/compiler',{ code:'cat("third")' })).status,429);
    assert.equal((await request(`/api/compiler/sessions/${jobs[0].sessionId}`,undefined,'DELETE',otherToken)).status,403);
    assert.equal((await request(`/api/compiler/sessions/${jobs[0].sessionId}`,undefined,'DELETE')).status,200);
    assert.equal((await fetch(jobs[0].link)).status,404);
    assert.match(await (await fetch(jobs[1].link)).text(),/SECOND_SESSION/);
  }finally{
    for(const job of jobs)await request(`/api/compiler/sessions/${job.sessionId}`,undefined,'DELETE');
  }
});
test('exited Shiny process releases its session without waiting fifteen minutes', async () => {
  const code = 'library(shiny); later::later(function() quit(save="no"), delay=5); shinyApp(fluidPage("Temporary app"), function(input, output) {})';
  const response = await request('/api/compiler/newshiny', { code });
  assert.equal(response.status, 200, await response.clone().text());
  const job = await response.json();
  await new Promise((resolve) => setTimeout(resolve, 6500));
  assert.equal((await fetch(job.link)).status, 404, 'dead process removes its public session');
  const next = await request('/api/compiler', { code: 'cat("slot available")' });
  assert.equal(next.status, 200);
});
test('long running R job times out and releases the slot', async () => {
  const response = await request('/api/compiler', { code: 'Sys.sleep(35)' });
  assert.equal(response.status, 504);
  const next = await request('/api/compiler', { code: 'cat("slot released")' });
  assert.equal(next.status, 200);
  assert.match(await next.text(), /slot released/);
});
