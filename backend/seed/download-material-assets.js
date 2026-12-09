const fs = require('node:fs/promises');
const path = require('node:path');
const { createHash } = require('node:crypto');
const { validImage } = require('../src/validation');
const directory = path.join(__dirname, '..', 'data', 'assets');
const hash = value => createHash('sha256').update(value).digest('hex');

function imageType(buffer, mime) {
  const type = mime?.split(';')[0].trim().toLowerCase();
  if (type === 'image/png' || type === 'image/jpeg') return { contentType:validImage(buffer, type), extension:type === 'image/png' ? 'png' : 'jpg' };
  if (buffer.length < 24 || buffer.length > 5 * 1024 * 1024) throw new Error('Invalid image size');
  if (type === 'image/gif' && /^GIF8[79]a$/.test(buffer.toString('ascii', 0, 6)) && buffer.readUInt16LE(6) && buffer.readUInt16LE(8) && buffer.readUInt16LE(6) * buffer.readUInt16LE(8) <= 20000000 && buffer.at(-1) === 0x3b) return { contentType:type, extension:'gif' };
  if (type === 'image/webp' && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.readUInt32LE(4) + 8 === buffer.length && buffer.toString('ascii', 8, 12) === 'WEBP' && ['VP8 ', 'VP8L', 'VP8X'].includes(buffer.toString('ascii', 12, 16)) && buffer.readUInt32LE(16) <= buffer.length - 20) return { contentType:type, extension:'webp' };
  throw new Error('Response is not a supported raster image');
}

async function downloadMaterialAssets() {
  const sources = new Map();
  const moduleDirectory = path.join(__dirname, '..', 'data', 'module');
  for (const name of (await fs.readdir(moduleDirectory)).filter(name => /^Modul-\d+\.md$/.test(name)).sort()) {
    const markdown = await fs.readFile(path.join(moduleDirectory, name), 'utf8');
    for (const match of markdown.matchAll(/!\[[^\]]*\]\((https?:\/\/[^\s)]+)\)/g)) {
      if (!/^https:\/\/github\.com\/user-attachments\/assets\/[\da-f-]+$/i.test(match[1])) throw new Error(`Unexpected image source in ${name}`);
      sources.set(match[1], [...(sources.get(match[1]) || []), name]);
    }
  }
  await fs.mkdir(directory, { recursive:true });
  let previous;
  try { previous = JSON.parse(await fs.readFile(path.join(directory, 'manifest.json'), 'utf8')); } catch (error) { if (error.code !== 'ENOENT') throw error; }
  const assets = {};
  const queue = [...sources];
  await Promise.all(Array.from({ length:4 }, async () => {
    while (queue.length) {
      const [sourceUrl, sourceFiles] = queue.shift();
      try {
        const existing = previous?.assets[sourceUrl];
        if (existing?.status === 'available' && /^[\da-f]{64}\.(png|jpg|gif|webp)$/.test(existing.file)) {
          try {
            const buffer = await fs.readFile(path.join(directory, existing.file));
            imageType(buffer, existing.contentType);
            if (hash(buffer) === existing.sha256) { assets[sourceUrl] = { ...existing, sourceFiles }; continue; }
          } catch (error) { if (error.code !== 'ENOENT') throw error; }
        }
        const response = await fetch(sourceUrl, { signal:AbortSignal.timeout(20000), headers:{ accept:'image/png,image/jpeg,image/gif,image/webp' } });
        if (!response.ok) throw new Error(`HTTP ${response.status}`);
        const chunks = [];
        let bytes = 0;
        for await (const chunk of response.body) {
          bytes += chunk.length;
          if (bytes > 5 * 1024 * 1024) { await response.body.cancel().catch(() => {}); throw new Error('Image exceeds 5 MB'); }
          chunks.push(chunk);
        }
        const buffer = Buffer.concat(chunks), type = imageType(buffer, response.headers.get('content-type'));
        const file = `${hash(sourceUrl)}.${type.extension}`;
        await fs.writeFile(path.join(directory, file), buffer, { flag:'wx' }).catch(async error => {
          if (error.code !== 'EEXIST' || hash(await fs.readFile(path.join(directory, file))) !== hash(buffer)) throw error;
        });
        assets[sourceUrl] = { status:'available', file, objectPath:`modules/legacy-assets/${file}`, contentType:type.contentType, bytes:buffer.length, sha256:hash(buffer), sourceFiles };
      } catch (error) {
        assets[sourceUrl] = { status:'unavailable', error:error.name === 'TimeoutError' ? 'Download timed out after 20 seconds' : error.message, sourceFiles };
      }
    }
  }));
  const manifest = { version:1, references:[...sources.values()].reduce((sum, files) => sum + files.length, 0), assets:Object.fromEntries(Object.entries(assets).sort(([a], [b]) => a.localeCompare(b))) };
  await fs.writeFile(path.join(directory, 'manifest.json'), `${JSON.stringify(manifest, null, 2)}\n`);
  const unavailable = Object.values(assets).filter(asset => asset.status !== 'available').length;
  console.log(JSON.stringify({ references:manifest.references, unique:sources.size, available:sources.size - unavailable, unavailable }));
  if (unavailable) process.exitCode = 1;
  return manifest;
}

if (require.main === module) downloadMaterialAssets().catch(error => { console.error(error.message); process.exitCode = 1; });
module.exports = { downloadMaterialAssets, imageType };
