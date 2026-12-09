const { createHash } = require('node:crypto');
const originalHashes = {
  4: '077d884dc631e1a723476e67b6812cdfa69b979134cfc8921fc2a0155d37ca86',
  7: '6f579f03915d14b6bb86cfee915028d0b446892af9324027e629f79c996d797b',
};
function needsLessonUpgrade(chapter, data) {
  if (data?.seedVersion !== 1 || typeof data.codeSampel !== 'string' || !originalHashes[chapter]) return false;
  return createHash('sha256').update(data.codeSampel.replace(/\r\n/g, '\n')).digest('hex') === originalHashes[chapter];
}
module.exports = { needsLessonUpgrade };
