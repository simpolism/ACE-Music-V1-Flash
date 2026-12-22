import test from 'node:test';
import assert from 'node:assert/strict';
import {Tree} from '../preview/loom/tree.mjs';
test('a later fork survives returning to an earlier junction',()=>{
 const t=new Tree(), b=t.add(0), c=t.add(b), d=t.add(0);
 assert.deepEqual(t.path(c),[0,b,c]);
 assert.deepEqual(t.path(d),[0,d]);
 assert.deepEqual(t.children(0),[b,d]);
 assert.deepEqual(t.leaves(),[c,d]);
});import {phrase, rate} from '../preview/loom/cue.mjs';
test('repeatable audio, distinct siblings, bounded level, no clicks at joins',()=>{
 const a=phrase(3,1), b=phrase(4,1);
 assert.equal(a.length,rate*4); assert.deepEqual(a,phrase(3,1));
 assert.notDeepEqual(a,b); assert.ok(a.every(v=>Math.abs(v)<1));
 assert.equal(Math.abs(a[0])+Math.abs(a.at(-1)),0);
});
import {operation} from '../preview/loom/live.mjs';
test('alternate forks the shared parent; next reveals unused audio before resampling',()=>{
 const t=new Tree();t.add(0);t.add(0);t.add(2);
 const tracks=['root','root','b','b'];
 assert.deepEqual(operation(t,tracks,2,true),{parent:0,id:'root',seconds:4,fork:true});
 assert.deepEqual(operation(t,tracks,3,true),{parent:2,id:'b',seconds:8,fork:true});
 assert.deepEqual(operation(t,tracks,1,false),{parent:1,id:'root',seconds:8,fork:false});
 assert.equal(operation(t,tracks,2,false).fork,true);
});
