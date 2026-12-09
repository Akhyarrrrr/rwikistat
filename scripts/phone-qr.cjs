const fs = require('node:fs');
const path = require('node:path');
const { toQR } = require('../mobile/node_modules/toqr');
const { PNG } = require('../backend/node_modules/pngjs');
const root = path.resolve(__dirname, '..');
const env = fs.readFileSync(path.join(root, 'mobile/.env.local'), 'utf8');
const api = env.match(/^EXPO_PUBLIC_API_URL=(.+)$/m)?.[1]?.trim();
if (!api) throw new Error('Jalankan npm run config:local terlebih dahulu.');
const url = new URL(api);
url.protocol = 'http:';
url.port = '8081';
const link = `exp://${url.host}`;
const qr = toQR(link);
const extent = Math.sqrt(qr.length);
if (!Number.isInteger(extent) || extent < 21) throw new Error('QR matrix tidak valid.');
const size = (extent + 8) * 8;
const png = new PNG({ width:size, height:size });
png.data.fill(255);
for (let y=0; y<size; y++) for (let x=0; x<size; x++) {
  const row=Math.floor(y/8)-4, col=Math.floor(x/8)-4;
  if (row>=0 && col>=0 && row<extent && col<extent && qr[row*extent+col]) {
    const pixel=(y*size+x)*4;
    png.data[pixel]=0; png.data[pixel+1]=0; png.data[pixel+2]=0;
  }
}
const output=path.join(root,'.local','iphone-expo.png');
fs.mkdirSync(path.dirname(output),{ recursive:true });
fs.writeFileSync(output,PNG.sync.write(png));
console.log(`${link}\n${output}`);
