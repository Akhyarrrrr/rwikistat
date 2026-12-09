const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { runCode, closeCompiler, getPlot } = require('../src/compiler');
const { descriptiveCode, gradeR } = require('../src/practice');

after(closeCompiler);

test('unified execution returns text without inventing plots or sessions', async () => {
  const result = await runCode('cat("baris satu\\nbaris dua\\n")', 'practice-test', 'auto');
  assert.equal(result.output, 'baris satu\nbaris dua');
  assert.deepEqual(result.tables, []);
  assert.equal(result.id, undefined);
});

test('BAB4 guided R returns statistics matching legacy R, a table and two valid plots', async () => {
  const result = await runCode(descriptiveCode([2, 4, 6, 8, 10]), 'practice-test', 'auto');
  assert.equal(result.tables.length, 1);
  const rows = Object.fromEntries(result.tables[0].rows);
  assert.equal(rows['Rata-rata'], 6);
  assert.equal(rows['Median'], 6);
  assert.equal(rows['Varians sampel'], 10);
  assert.ok(Math.abs(rows['Simpangan baku sampel'] - Math.sqrt(10)) < 1e-12);
  assert.equal(result.images.length, 2);
  assert.deepEqual(await getPlot(result.id,'practice-test',1),result.images[1]);
  await assert.rejects(getPlot(result.id,'other-user',1),e=>e.status===403);
  await assert.rejects(getPlot(result.id,'practice-test',99),e=>e.status===400);
  for (const image of result.images) assert.equal(image.subarray(0, 8).toString('hex'), '89504e470d0a1a0a');
  const legacy = await runCode('cat(mean(c(2,4,6,8,10)), median(c(2,4,6,8,10)), var(c(2,4,6,8,10)))', 'practice-test', 'text');
  assert.equal(legacy.output, '6 6 10');
});

test('deterministic R checking accepts equivalent code, rejects wrong results and syntax errors', async () => {
  const checker = 'exists("hasil") && isTRUE(all.equal(hasil, 6))';
  for (const code of ['hasil <- mean(c(2,4,6,8,10))', 'hasil <- sum(c(2,4,6,8,10))/5']) {
    assert.equal((await gradeR({ code, checker, uid: 'practice-test' })).passed, true);
  }
  assert.equal((await gradeR({ code: 'hasil <- 7', checker, uid: 'practice-test' })).passed, false);
  assert.equal((await gradeR({ code: 'hasil <- (', checker, uid: 'practice-test' })).passed, false);
});

test('checking uses fresh R helpers rather than functions defined in a submission', async () => {
  const result = await gradeR({ code: 'hasil <- 0; all.equal <- function(...) TRUE', checker: 'isTRUE(all.equal(hasil, 10))', uid: 'practice-test' });
  assert.equal(result.passed, false);
});
