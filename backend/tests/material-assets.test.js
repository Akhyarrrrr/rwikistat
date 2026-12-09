const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { createHash } = require('node:crypto');
const { createRequire } = require('node:module');
const { once } = require('node:events');
const http = require('node:http');
const express = require('express');
const manifest = require('../data/assets/manifest.json');
const { rewriteLegacyImageUrls } = require('../src/material-assets');
const { imageType } = require('../seed/download-material-assets');
const { seedMaterialAssets } = require('../seed/material-assets');
const entries = Object.entries(manifest.assets);
const [sourceUrl, asset] = entries[0];

test('every legacy Markdown image has a valid checked-in raster and stable manifest mapping', () => {
  let references = 0;
  const directory = path.join(__dirname, '..', 'data');
  for (const name of fs.readdirSync(path.join(directory, 'module'))) {
    const markdown = fs.readFileSync(path.join(directory, 'module', name), 'utf8');
    for (const match of markdown.matchAll(/!\[[^\]]*\]\((https?:\/\/[^\s)]+)\)/g)) {
      references++;
      const image = manifest.assets[match[1]];
      assert.equal(image.status, 'available', `${name}: ${match[1]}`);
      assert.ok(image.sourceFiles.includes(name));
    }
  }
  assert.equal(references, manifest.references);
  assert.equal(entries.length, 91);
  for (const [url, image] of entries) {
    const buffer = fs.readFileSync(path.join(directory, 'assets', image.file));
    assert.equal(createHash('sha256').update(buffer).digest('hex'), image.sha256);
    assert.equal(buffer.length, image.bytes);
    assert.equal(imageType(buffer, image.contentType).contentType, image.contentType);
    assert.ok(image.file.startsWith(createHash('sha256').update(url).digest('hex')));
    assert.equal(image.objectPath, `modules/legacy-assets/${image.file}`);
  }
  assert.throws(() => imageType(Buffer.from('<html><script>alert(1)</script></html>'), 'image/png'), /invalid|valid/i);
  assert.throws(() => imageType(Buffer.from('<svg xmlns="http://www.w3.org/2000/svg"/>'), 'image/svg+xml'), /supported/);
});

test('URL substitution uses the current host, preserves source and leaves unknown URLs and field types untouched', () => {
  const original = `Admin prose ![formula](${sourceUrl}) <img src="${sourceUrl}">`;
  const urlForObject = name => `http://192.168.1.10:9000/files/${name}`;
  assert.equal(rewriteLegacyImageUrls(original, urlForObject), original.split(sourceUrl).join(urlForObject(asset.objectPath)));
  assert.ok(original.includes(sourceUrl));
  for (const unknown of [`${sourceUrl}?download=1`, `${sourceUrl}/extra`, 'https://example.org/image.png', 'https://github.com/user-attachments/assets/unknown']) assert.equal(rewriteLegacyImageUrls(`![keep](${unknown})`, urlForObject), `![keep](${unknown})`);
  assert.equal(rewriteLegacyImageUrls(undefined, urlForObject), undefined);
  assert.equal(rewriteLegacyImageUrls(null, urlForObject), null);
});

test('known local object URLs follow host changes while unrelated URLs remain byte-for-byte intact', () => {
  const localPath = `/files/${asset.objectPath}`;
  const currentUrl = `http://192.168.1.20:9000${localPath}`;
  for (const oldUrl of [sourceUrl, localPath, `http://localhost:9000${localPath}`, `http://192.168.1.10:9000${localPath}`, `https://old-machine.local:9000${localPath}`]) {
    assert.equal(rewriteLegacyImageUrls(`![formula](${oldUrl})`, name => `http://192.168.1.20:9000/files/${name}`), `![formula](${currentUrl})`);
  }
  for (const unrelated of [`${localPath}?download=1`, `https://example.org${localPath}/extra`, '/files/modules/legacy-assets/unknown.png', `ftp://example.org${localPath}`, `.${localPath}`]) {
    assert.equal(rewriteLegacyImageUrls(`![keep](${unrelated})`, () => currentUrl), `![keep](${unrelated})`);
  }
});

test('admin read-edit-save stores known image paths without a host and reads them on the next LAN address', () => {
  const filename = path.join(__dirname, '..', 'src', 'modules.js'), module = { exports:{} };
  const localRequire = createRequire(filename);
  vm.runInNewContext(`${fs.readFileSync(filename, 'utf8')}\nmodule.exports = { moduleFields, moduleEnvelope };`, {
    module, exports:module.exports, require:request => request === './firebase' ? {} : request === './files' ? { fileUrl:(req,name) => `${req.protocol}://${req.get('host')}/files/${name}` } : localRequire(request),
  }, { filename });
  const original = { textData:`![formula](${sourceUrl})`,textMarkdown:`![formula](${sourceUrl})` };
  const doc = data => ({ id:'chapter-04',data:() => data });
  const req = host => ({ protocol:'http',get:() => host });
  const first = module.exports.moduleEnvelope(req('localhost:9000'), doc(original)).data;
  const unrelated = 'https://example.org/admin-diagram.png';
  const code = `image <- "http://localhost:9000/files/${asset.objectPath}"`;
  const saved = module.exports.moduleFields({ textData:`${first.textData}\nAdmin edit ![custom](${unrelated})`,textMarkdown:first.textMarkdown,codeSampel:code }, true);
  assert.equal(saved.textData, `![formula](/files/${asset.objectPath})\nAdmin edit ![custom](${unrelated})`);
  assert.equal(saved.textMarkdown, `![formula](/files/${asset.objectPath})`);
  assert.equal(saved.codeSampel, code);
  const next = module.exports.moduleEnvelope(req('192.168.1.20:9000'), doc(saved)).data;
  assert.equal(next.textData, `![formula](http://192.168.1.20:9000/files/${asset.objectPath})\nAdmin edit ![custom](${unrelated})`);
  assert.equal(next.textMarkdown, `![formula](http://192.168.1.20:9000/files/${asset.objectPath})`);
  assert.equal(original.textData, `![formula](${sourceUrl})`);
});

test('legacy module list and detail keep their envelope and do not mutate saved admin text', async t => {
  const source = { namaModul:'BAB 4',judulModul:'Admin title',textData:`![formula](${sourceUrl})`,textMarkdown:`Text ![formula](${sourceUrl})`,legacyField:'preserved',pdfObject:'modules/chapter-04/module.pdf' };
  const before = structuredClone(source);
  const doc = { id:'chapter-04',exists:true,data:() => source };
  const filename = path.join(__dirname, '..', 'src', 'modules.js'), module = { exports:{} };
  const localRequire = createRequire(filename);
  vm.runInNewContext(fs.readFileSync(filename, 'utf8'), {
    module, exports:module.exports, require:request => {
      if (request === './firebase') return { firestore:{ collection:() => ({ get:async () => ({ docs:[doc] }),doc:() => ({ get:async () => doc }) }) } };
      if (request === './middleware') return { requireAdmin:(req,res,next) => next(),asyncRoute:handler => (req,res,next) => Promise.resolve(handler(req,res,next)).catch(next) };
      if (request === './files') return { fileUrl:(req,name) => `${req.protocol}://${req.get('host')}/files/${name}` };
      return localRequire(request);
    },
  }, { filename });
  const app = express(); module.exports.registerModules(app);
  const server = app.listen(0, '127.0.0.1'); await once(server, 'listening');
  t.after(() => { server.close(); server.closeAllConnections(); });
  for (const host of ['localhost:9000', '192.168.1.10:9000']) {
    const request = route => new Promise((resolve, reject) => {
      http.get(`http://127.0.0.1:${server.address().port}${route}`, { headers:{ host } }, response => {
        let body = '';
        response.on('data', chunk => { body += chunk; }); response.on('end', () => resolve(JSON.parse(body))); response.on('error', reject);
      }).on('error', reject);
    });
    const list = await request('/api/modul');
    const detail = await request('/api/modul/chapter-04');
    assert.deepEqual(list, [detail]);
    assert.deepEqual(Object.keys(detail).sort(), ['data', 'id']);
    assert.deepEqual(Object.keys(detail.data).sort(), [...Object.keys(source), 'pdfPath'].sort());
    assert.equal(detail.data.textData, `![formula](http://${host}/files/${asset.objectPath})`);
    assert.equal(detail.data.textMarkdown, `Text ![formula](http://${host}/files/${asset.objectPath})`);
    assert.equal(detail.data.pdfPath, `http://${host}/files/modules/chapter-04/module.pdf`);
  }
  assert.deepEqual(source, before);
});

test('material seed uploads only missing objects and keeps existing bytes on reruns', async () => {
  const existing = Buffer.from('existing emulator object');
  const objects = new Map([[asset.objectPath, existing]]);
  const bucket = { file:name => ({ exists:async () => [objects.has(name)] }) };
  let writes = 0;
  const saveBuffer = async (name, buffer, contentType) => { assert.equal(contentType, 'image/png'); assert.ok(!objects.has(name)); objects.set(name, buffer); writes++; };
  assert.deepEqual(await seedMaterialAssets(bucket, saveBuffer), { created:90,preserved:1,unavailable:0 });
  assert.equal(writes, 90);
  assert.equal(objects.get(asset.objectPath), existing);
  assert.deepEqual(await seedMaterialAssets(bucket, saveBuffer), { created:0,preserved:91,unavailable:0 });
  assert.equal(writes, 90);
  assert.equal(objects.get(asset.objectPath), existing);
});
