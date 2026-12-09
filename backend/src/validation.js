const { PNG } = require('pngjs');
const jpegDecoder = require('jpeg-js');
function fail(status, message) { return Object.assign(new Error(message), { status }); }
function text(value, name, max = 1000) {
  if (typeof value !== 'string' || !value.trim() || value.trim().length > max) throw fail(400, `${name} wajib diisi, maksimal ${max} karakter.`);
  return value.trim();
}
function npmEmail(nim) {
  if (!/^\d{13}$/.test(nim || '')) throw fail(400, 'NPM harus berisi 13 digit.');
  return `${nim}@example.com`;
}
function registrationFields(body) {
  if (!body || typeof body !== 'object' || Array.isArray(body)) throw fail(400, 'Data pendaftaran tidak valid.');
  const displayName = text(body.name, 'Nama', 100);
  if (displayName.length < 2) throw fail(400, 'Nama minimal 2 karakter.');
  const email = text(body.email, 'Email', 254).toLowerCase(), local = email.split('@')[0];
  if (local.length > 64 || local.startsWith('.') || local.endsWith('.') || local.includes('..') || !/^[a-z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?(?:\.[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?)+$/i.test(email)) throw fail(400, 'Alamat email tidak valid.');
  if (typeof body.password !== 'string' || body.password.length < 8 || body.password.length > 128 || !body.password.trim()) throw fail(400, 'Password harus berisi 8 sampai 128 karakter.');
  return { displayName, email, password:body.password };
}
function validImage(buffer, mime, pngOnly = false) {
  if (!Buffer.isBuffer(buffer) || buffer.length < 24 || buffer.length > 5 * 1024 * 1024) throw fail(400, 'Gambar tidak valid atau melebihi 5 MB.');
  const png = buffer.subarray(0, 8).equals(Buffer.from([137,80,78,71,13,10,26,10]));
  const jpeg = buffer[0] === 255 && buffer[1] === 216 && buffer[2] === 255 && buffer.at(-2) === 255 && buffer.at(-1) === 217;
  if (mime === 'image/png' && png) {
    const width = buffer.readUInt32BE(16), height = buffer.readUInt32BE(20);
    if (!width || !height || width * height > 20000000) throw fail(400, 'Dimensi gambar terlalu besar.');
    try { PNG.sync.read(buffer, { checkCRC: true }); } catch { throw fail(400, 'File PNG tidak valid.'); }
    return 'image/png';
  }
  if (!pngOnly && mime === 'image/jpeg' && jpeg) {
    try { jpegDecoder.decode(buffer, { maxResolutionInMP:20, maxMemoryUsageInMB:128, tolerantDecoding:false }); } catch { throw fail(400, 'File JPEG tidak valid.'); }
    return 'image/jpeg';
  }
  throw fail(400, pngOnly ? 'File harus berupa PNG yang valid.' : 'File harus berupa PNG atau JPEG yang valid.');
}
async function validPdf(file) {
  if (!file || file.mimetype !== 'application/pdf' || !Buffer.isBuffer(file.buffer) || !file.buffer.subarray(0,5).equals(Buffer.from('%PDF-')) || !file.buffer.subarray(-2048).includes(Buffer.from('%%EOF'))) throw fail(400, 'PDF wajib diisi dengan file PDF yang valid.');
  try {
    const { PDFDocument } = require('pdf-lib');
    const document = await PDFDocument.load(file.buffer, { throwOnInvalidObject:true });
    if (document.getPageCount() < 1) throw new Error('No pages');
  } catch { throw fail(400,'Struktur PDF tidak valid atau PDF terenkripsi.'); }
}
function own(req, uid) { if (req.user.uid !== uid) throw fail(403, 'Data ini hanya dapat diakses pemiliknya.'); }
function page(value) { return Math.max(1, Math.min(10000, Number.parseInt(value, 10) || 1)); }
module.exports = { fail, text, npmEmail, registrationFields, validImage, validPdf, own, page };
