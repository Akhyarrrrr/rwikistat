const { test, after } = require('node:test');
const assert = require('node:assert/strict');
const { runCode, closeCompiler } = require('../src/compiler');
const { presets, practiceCode } = require('../src/practice-presets');

after(closeCompiler);

const counts = {
  vector:[2,1], sampling:[2,1], 'data-types':[2,1], frequency:[1,2],
  descriptive:[1,2], events:[2,1], conditional:[1,1], binomial:[2,1],
  normal:[1,1], interval:[1,1], 'one-sample':[1,1], paired:[2,1],
  regression:[2,2], anova:[3,3],
};
const expected = {
  vector:['Mean tanpa NA',5], sampling:['Mean populasi',137.5],
  descriptive:['Rata-rata',10], events:['Peluang kejadian',15/36],
  conditional:['P(A | B)',8/18], binomial:['P(X = k)',0.24609375],
  normal:['Skor z',1], interval:['Mean',10], 'one-sample':['Mean sampel',12],
  paired:['Mean selisih',2.6], regression:['Slope',1.7],
};

for (const preset of presets) {
  test(`real R guided practice: ${preset.kind}`, { timeout:45000 }, async () => {
    const result = await runCode(practiceCode(preset.kind,preset.defaultInputs),'preset-check','auto');
    assert.equal(result.tables.length,counts[preset.kind][0],'all tables extracted');
    assert.equal(result.images.length,counts[preset.kind][1],'all plots extracted');
    for (const image of result.images) assert.equal(image.subarray(0,8).toString('hex'),'89504e470d0a1a0a');
    for (const table of result.tables) assert.ok(table.rows.length>0 && table.columns.length>0);
    if (expected[preset.kind]) {
      const [label,value]=expected[preset.kind];
      const row=result.tables.flatMap(table=>table.rows).find(row=>row[0]===label);
      assert.ok(row,`statistic ${label} is present`);
      assert.ok(Math.abs(row[1]-value)<1e-10,`${label}: ${row[1]} ≈ ${value}`);
    }
    if (preset.kind==='data-types') assert.deepEqual(result.tables[1].rows,[['1',3],['2',2],['3',1]]);
    if (preset.kind==='frequency') assert.equal(result.tables[0].rows.reduce((sum,row)=>sum+row[2],0),12);
    if (preset.kind==='anova') assert.deepEqual(result.tables[0].rows.map(row=>row[1]),[5,8,11]);
  });
}
test('sampling the entire finite population has zero uncertainty in its mean',async()=>{
  const preset=presets.find(item=>item.kind==='sampling');
  const result=await runCode(practiceCode('sampling',{...preset.defaultInputs,sampleSize:preset.defaultInputs.values.length}),'preset-check','auto');
  const rows=Object.fromEntries(result.tables[1].rows);
  assert.equal(rows['Mean sampel'],137.5);
  assert.equal(rows['Estimasi galat baku mean'],0);
});
