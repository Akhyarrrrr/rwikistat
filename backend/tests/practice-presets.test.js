const {test}=require('node:test');
const assert=require('node:assert/strict');
const {presets,normalizeInputs,practiceCode}=require('../src/practice-presets');

test('every practice has a unique kind, usable fields, valid defaults and R code',()=>{
  assert.equal(presets.length,14);
  assert.equal(new Set(presets.map(p=>p.kind)).size,14);
  for(const preset of presets){
    assert.ok(preset.fields.length);
    assert.equal(new Set(preset.fields.map(f=>f.name)).size,preset.fields.length);
    const values=normalizeInputs(preset.kind,preset.defaultInputs);
    assert.ok(practiceCode(preset.kind,values).length>40,preset.kind);
  }
});

test('practice parameters reject coercion, invalid ranges and contradictory paired/count data',()=>{
  for(const [kind,inputs] of [
    ['normal',{mean:0,sd:0,threshold:1}],
    ['binomial',{trials:5,probability:0.5,at:6}],
    ['binomial',{trials:'5',probability:0.5,at:2}],
    ['paired',{before:[1,2,3],after:[1,2]}],
    ['regression',{x:[1,1,1],y:[2,3,4]}],
    ['conditional',{total:10,inA:8,inB:8,both:1}],
    ['vector',{values:[1,'2'],includeMissing:'no'}],
    ['interval',{values:[1,2,3],confidence:1}],
  ])assert.throws(()=>normalizeInputs(kind,inputs),e=>e.status===400,kind);
  assert.throws(()=>normalizeInputs('unknown',{}),e=>e.status===400);
  assert.equal(normalizeInputs('binomial',{trials:5,probability:0,at:0}).probability,0);
});
test('guided input budget fits the compiler code limit even with long numeric representations',()=>{
  const {validateCode}=require('../src/compiler');
  assert.doesNotThrow(()=>validateCode(practiceCode('vector',{values:Array(5000).fill(1),includeMissing:'no'})));
  assert.throws(()=>normalizeInputs('vector',{values:Array(5000).fill(1.2345678901234567),includeMissing:'no'}),e=>e.status===400);
  assert.throws(()=>normalizeInputs('regression',{x:Array.from({length:3000},(_,i)=>i+1.2345678901234567),y:Array.from({length:3000},(_,i)=>i+2.345678901234567)}),e=>e.status===400);
});
