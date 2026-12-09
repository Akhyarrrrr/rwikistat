const fs = require('node:fs/promises');
const path = require('node:path');
const { createHash } = require('node:crypto');
const manifest = require('../data/assets/manifest.json');

async function seedMaterialAssets(bucket, saveBuffer) {
  const result = { created:0, preserved:0, unavailable:0 };
  for (const asset of Object.values(manifest.assets)) {
    if (asset.status !== 'available') { result.unavailable++; continue; }
    if ((await bucket.file(asset.objectPath).exists())[0]) { result.preserved++; continue; }
    const buffer = await fs.readFile(path.join(__dirname, '..', 'data', 'assets', asset.file));
    if (createHash('sha256').update(buffer).digest('hex') !== asset.sha256) throw new Error(`Material image checksum mismatch: ${asset.file}`);
    await saveBuffer(asset.objectPath, buffer, asset.contentType);
    result.created++;
  }
  return result;
}

module.exports = { seedMaterialAssets };
