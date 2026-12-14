const test=require('node:test'), assert=require('node:assert/strict');
test('legacy comparisons need shared musical material, not just the same seed',async()=>{
  const {related,heldSeed}=await import('../../web/takes.js');
  assert.equal(related('bass, FM, drums','bass, FM, bells'),true);
  assert.equal(related('bass, FM, drums','orchestra, drums'),false);
  assert.equal(related('',''),false);
  assert.equal(heldSeed('0',()=>99),'0');
  assert.equal(heldSeed('-1',()=>99),'99');
  assert.equal(heldSeed('',()=>99),'99');
});
test('compare captions including repeated and reordered keywords and nested sampling', async()=>{
  const {delta}=await import('../../web/takes.js');
  const base={caption:'bass, bells',sampling:{music:{temperature:1}},seed:0};
  assert.deepEqual(delta(base,{...base,caption:'bass, brass',sampling:{music:{temperature:1.05}}}),['+ brass','− bells','music temperature 1 → 1.05']);
  assert.deepEqual(delta(base,{...base,caption:'bells, bass'}),['Prompt edited']);
  assert.deepEqual(delta(base,{...base,caption:'bass, bells, bells'}),['+ bells']);
  assert.deepEqual(delta(base,{...base,seed:9}),['seed 0 → 9']);
});
