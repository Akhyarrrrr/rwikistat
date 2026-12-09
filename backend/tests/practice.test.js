const { test } = require('node:test');
const assert = require('node:assert/strict');
const { validatePractice, descriptiveCode } = require('../src/practice');
const { parseOutput } = require('../src/compiler');

test('guided practice rejects coercion, nonfinite values and excessive data', () => {
  for (const values of [[], [1], [1, '2'], [1, Infinity], Array(5001).fill(1)]) {
    assert.throws(() => validatePractice({ kind: 'descriptive', inputs: { values } }), e => e.status === 400);
  }
  assert.deepEqual(validatePractice({ kind: 'descriptive', inputs: { values: [2, 4] } }).values, [2, 4]);
  assert.throws(() => validatePractice({ kind: 'unknown' }), e => e.status === 400);
  assert.throws(() => validatePractice({ kind: 'code', code: '' }), e => e.status === 400);
  assert.match(descriptiveCode([2, 4]), /var\(nilai\)/);
});

test('unified R output keeps line breaks and extracts multiple plots and a typed table', () => {
  const png = Buffer.from('89504e470d0a1a0a', 'hex');
  const table = { title: 'Hasil R', columns: ['Ukuran', 'Nilai'], rows: [['Mean', 3], ['NA', null]] };
  const output = `baris satu\nbaris dua\nRWIKISTAT_TABLE:${Buffer.from(JSON.stringify(table)).toString('base64')}\nRWIKISTAT_PNG:${png.toString('base64')}\nRWIKISTAT_PNG:${png.toString('base64')}\n`;
  const result = parseOutput(output, 'peringatan\n');
  assert.equal(result.output, 'baris satu\nbaris dua\nperingatan');
  assert.deepEqual(result.tables, [table]);
  assert.equal(result.images.length, 2);
  assert.deepEqual(result.images[1], png);
});

test('invalid graph or table envelopes fail explicitly instead of corrupting the result', () => {
  assert.throws(() => parseOutput('RWIKISTAT_PNG:YWJjZA=='), e => e.status === 422);
  const invalid = Buffer.from(JSON.stringify({ columns: ['A'], rows: [[1, 2]] })).toString('base64');
  assert.throws(() => parseOutput(`RWIKISTAT_TABLE:${invalid}`), e => e.status === 422);
});

test('R logical table cells keep their meaning in JSON clients', () => {
  const table = { columns: ['Lulus'], rows: [[true], [false], [null]], title: 'Logika R' };
  const encoded = Buffer.from(JSON.stringify(table)).toString('base64');
  assert.deepEqual(parseOutput(`RWIKISTAT_TABLE:${encoded}`).tables[0].rows, [['TRUE'], ['FALSE'], [null]]);
});
