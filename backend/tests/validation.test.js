const test = require('node:test');
const assert = require('node:assert/strict');
const { spawnSync } = require('node:child_process');
const { PNG } = require('pngjs');
const { validImage,npmEmail,validPdf,registrationFields } = require('../src/validation');

test('email registration validates names, addresses and unmodified passwords at the trust boundary',() => {
  assert.equal(typeof registrationFields,'function');
  assert.deepEqual(registrationFields({ name:'  Student Name ',email:' Student@Example.org ',password:' pass 123 ' }),{ displayName:'Student Name',email:'student@example.org',password:' pass 123 ' });
  for (const input of [
    { name:'A' },{ name:'x'.repeat(101) },{ name:123 },
    { email:'bad' },{ email:'a..b@example.org' },{ email:'a\0@example.org' },{ email:'a@example..org' },{ email:'x'.repeat(255)+'@example.org' },{ email:null },
    { password:'short' },{ password:' '.repeat(8) },{ password:'x'.repeat(129) },{ password:123456789 },
  ]) assert.throws(() => registrationFields({ name:'Student',email:'student@example.org',password:'Registration123!',...input }),error => error.status === 400);
  assert.throws(() => registrationFields(null),error => error.status === 400);
});
test('NPM identity accepts exactly thirteen digits and uses dummy domain',() => {
  assert.equal(npmEmail('0000000000001'),'0000000000001@example.com');
  for (const value of ['admin','123','0000000000001@x.com',null]) assert.throws(() => npmEmail(value));
});
test('image MIME and content must agree, PNG must decode with valid CRC',() => {
  const png = PNG.sync.write(new PNG({ width:1,height:1 }));
  assert.equal(validImage(png,'image/png',true),'image/png');
  assert.throws(() => validImage(png,'image/jpeg'));
  assert.throws(() => validImage(Buffer.from('<script>x</script>'),'image/png'));
  const corrupted = Buffer.from(png); corrupted[35] ^= 255;
  assert.throws(() => validImage(corrupted,'image/png'));
  const fakeJpeg=Buffer.alloc(30);fakeJpeg.set([255,216,255]);fakeJpeg.set([255,217],28);
  assert.throws(() => validImage(fakeJpeg,'image/jpeg'));
});
test('storage cannot inherit a remote global SDK emulator override',() => {
  const child=spawnSync(process.execPath,['-e',"require('./src/config');process.stdout.write(process.env.STORAGE_EMULATOR_HOST)"],{ cwd:require('node:path').join(__dirname,'..'),env:{ ...process.env,STORAGE_EMULATOR_HOST:'https://storage.googleapis.com' },encoding:'utf8' });
  assert.equal(child.status,0);assert.match(child.stdout,/^http:\/\/(127\.0\.0\.1|localhost):9199$/);
});
test('PDF rejects misleading MIME, header-only, and structurally fake files',async () => {
  await assert.rejects(validPdf({ mimetype:'application/pdf',buffer:Buffer.from('%PDF-fake') }));
  await assert.rejects(validPdf({ mimetype:'image/png',buffer:Buffer.from('%PDF-1.7\n%%EOF') }));
  await assert.rejects(validPdf({ mimetype:'application/pdf',buffer:Buffer.from('%PDF-1.7\n%%EOF') }));
  const buffer=await require('node:fs/promises').readFile(require('node:path').join(__dirname,'..','data','pdf','BAB 1.pdf'));
  await validPdf({ mimetype:'application/pdf',buffer });
});
test('local config fails closed against cloud project and remote emulator endpoints',() => {
  for (const override of [{ FIREBASE_PROJECT_ID:'production-project' },{ FIRESTORE_EMULATOR_HOST:'example.com:8090' },{ FIREBASE_AUTH_EMULATOR_HOST:'127.0.0.1:99999' }]) {
    const child = spawnSync(process.execPath,['-e',"require('./src/config')"],{ cwd:require('node:path').join(__dirname,'..'),env:{ ...process.env,...override },encoding:'utf8' });
    assert.notEqual(child.status,0);
  }
});
