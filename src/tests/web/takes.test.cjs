const test=require('node:test'), assert=require('node:assert/strict');
test('compare captions including repeated and reordered keywords and nested sampling', async()=>{
  const {delta}=await import('../../web/takes.js');
  const base={caption:'bass, bells',sampling:{music:{temperature:1}},seed:0};
  assert.deepEqual(delta(base,{...base,caption:'bass, brass',sampling:{music:{temperature:1.05}}}),['+ brass','− bells','music temperature 1 → 1.05']);
  assert.deepEqual(delta(base,{...base,caption:'bells, bass'}),['Prompt edited']);
  assert.deepEqual(delta(base,{...base,caption:'bass, bells, bells'}),['+ bells']);
  assert.deepEqual(delta(base,{...base,seed:9}),['seed 0 → 9']);
});
