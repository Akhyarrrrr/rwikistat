const fs = require('node:fs');
const path = require('node:path');
const manifest = require('../data/assets/manifest.json');
const availableAssets = new Map(Object.entries(manifest.assets).filter(([, asset]) => asset.status === 'available' && fs.existsSync(path.join(__dirname, '..', 'data', 'assets', asset.file))));
const availableObjectPaths = new Map([...availableAssets.values()].map(asset => [`/files/${asset.objectPath}`, asset]));

function rewriteLegacyImageUrls(value, urlForObject) {
  if (typeof value !== 'string') return value;
  return value.replace(/https?:\/\/[^\s<>"')\]]+|(?<![\w:/.])\/files\/modules\/legacy-assets\/[^\s<>"')\]]+/g, imageUrl => {
    const asset = availableAssets.get(imageUrl) || availableObjectPaths.get(imageUrl.replace(/^https?:\/\/[^/?#]+(?=\/)/, ''));
    return asset ? urlForObject(asset.objectPath) : imageUrl;
  });
}

module.exports = { rewriteLegacyImageUrls };
