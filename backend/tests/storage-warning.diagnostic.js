const assert = require('node:assert/strict');
const { createHash } = require('node:crypto');
const { bucket } = require('../src/firebase');
async function downloadWithDeadline(file) {
  let timeout;
  try {
    return await Promise.race([
      file.download(),
      new Promise((resolve,reject) => { timeout=setTimeout(() => reject(new Error('Local Storage diagnostic download exceeded 10 seconds.')),10000); }),
    ]);
  } finally { clearTimeout(timeout); }
}

async function main() {
  const warnings = [];
  const collectWarning = warning => {
    if (warning.name === 'MaxListenersExceededWarning') {
      warnings.push({ type:warning.type,count:warning.count,emitter:warning.emitter });
    }
  };
  process.on('warning',collectWarning);
  try {
    let expectedHash;
    const warnedStreams = new Set();
    for (let index=0;index<5;index++) {
      const before = warnings.length;
      const [buffer] = await downloadWithDeadline(bucket.file('modules/chapter-01/module.pdf'));
      const hash = createHash('sha256').update(buffer).digest('hex');
      if (expectedHash) assert.equal(hash,expectedHash,'repeated downloads preserve every byte');
      else expectedHash = hash;
      await new Promise(resolve => setTimeout(resolve,30));
      const current = warnings.slice(before);
      for (const warning of current) {
        warnedStreams.add(warning.emitter);
        assert.equal(warning.emitter.destroyed,true,'warned SDK stream is destroyed after download');
        assert.equal(warning.emitter.closed,true,'warned SDK stream is closed after download');
        assert.equal(warning.emitter.readableEnded,true,'warned SDK stream reaches EOF');
        assert.ok(warning.emitter.listenerCount(warning.type)<=warning.count,'listener count does not keep growing after completion');
      }
      console.log(JSON.stringify({ download:index+1,bytes:buffer.length,warnings:current.map(warning=>({ type:warning.type,atWarning:warning.count,afterDownload:warning.emitter.listenerCount(warning.type),destroyed:warning.emitter.destroyed,closed:warning.emitter.closed })) }));
    }
    console.log(JSON.stringify({ downloads:5,byteIdentical:true,distinctWarnedStreams:warnedStreams.size }));
  } finally { process.removeListener('warning',collectWarning); }
}
main().catch(error => { console.error(error.code || error.name,error.message);process.exit(1); });
