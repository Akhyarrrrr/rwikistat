const { bucket } = require('./firebase');
const { fail } = require('./validation');
function objectName(value) {
  if (typeof value !== 'string' || !value || value.includes('..') || value.includes('\\') || !/^(modules|forum|history|avatars)\/[\w./-]+$/.test(value)) throw fail(400, 'Path file tidak valid.');
  return value;
}
async function saveBuffer(objectPath, buffer, contentType) { await bucket.file(objectName(objectPath)).save(buffer, { resumable: false, metadata: { contentType, cacheControl: 'private, max-age=0' } }); }
async function deleteObjects(names) {
  const results = await Promise.allSettled([...new Set(names)].map(name => bucket.file(objectName(name)).delete({ ignoreNotFound:true })));
  const errors = results.filter(result => result.status === 'rejected').map(result => result.reason);
  if (errors.length) throw new AggregateError(errors, 'Penghapusan file belum selesai. Silakan coba kembali.');
}
function fileUrl(req, objectPath) { return `${req.protocol}://${req.get('host')}/files/${objectName(objectPath).split('/').map(encodeURIComponent).join('/')}`; }
module.exports = { saveBuffer, deleteObjects, fileUrl, objectName };
