import test from 'node:test';
import assert from 'node:assert/strict';
import {evaluateRecheck,validScope,scope} from './recheck.mjs';
test('both colours with twelve available cannot satisfy the recheck',()=>{
 const result=evaluateRecheck(['N07','W07']);
 assert.equal(result.available,12);assert.equal(result.ready,false);
});
test('two eligible cartons provide fourteen but actual coverage proves recheck',()=>{
 const ids=['W07','N08'];
 assert.equal(evaluateRecheck(ids).available,14);
 assert.equal(evaluateRecheck(ids,[{id:'W07',m:5,l:0},{id:'N08',m:4,l:3}]).ready,false);
 assert.equal(evaluateRecheck(ids,[{id:'W07',m:6,l:0},{id:'N08',m:4,l:3}]).ready,true);
 assert.throws(()=>evaluateRecheck(ids,[{id:'W07',m:7,l:0},{id:'N08',m:4,l:2}]),/cannot exceed/);
});
test('previously opened, unknown or repeated carton IDs are not eligible',()=>{
 for(const ids of [['W08','N08'],['unknown'],['N08','N08']])assert.throws(()=>evaluateRecheck(ids));
});
test('unknown or replaced manifest scope is not current',()=>{
 assert.equal(validScope({scope,revision:1},{scope,revision:1}),true);
 for(const current of [null,{scope:'other',revision:1},{scope,revision:2}])assert.equal(validScope({scope,revision:1},current),false);
});
