import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reviewMaterials} from './review.mjs';
const scope={practice:true,orderId:'PRACTICE-01',revision:'R2',site:'Practice',material:'Jersey',unit:'g'};
const requirement={...scope,bom:'V2',required:300000,usageReviewed:true};
const lot={...scope,bom:'V1',id:'Lot-1',qa:'Passed in practice',booked:300000,received:300000,assigned:300000,issued:0};
test('300 kg assigned with no shortage cannot clear old BOM',()=>{
 const out=reviewMaterials({requirement,lot});
 assert.equal(out.shortage,0);assert.equal(out.state,'Needs review');
 assert.deepEqual(out.reasons,['Material lot or BOM version does not match']);
});
test('matching QA can clear practice only and allocations can conflict',()=>{
 const current={...lot,bom:'V2'};
 assert.equal(reviewMaterials({requirement,lot:current}).state,'Ready in practice');
 const out=reviewMaterials({requirement,lot:current,otherAllocations:[{...scope,lotId:lot.id,id:'other-1',quantity:100000}]});
 assert.equal(out.state,'Needs review');assert.equal(out.productionRelease,'Not authorised');assert.equal(out.assignedElsewhere,100000);
});
test('unit mismatch and unsupported issue are not skipped',()=>{
 const result=reviewMaterials({requirement,lot:{...lot,bom:'V2',unit:'yd',qa:'Failed in practice',issued:100}});
 assert.equal(result.state,'Needs review');assert.match(result.reasons.join(' '),/issue is not supported/);
 assert.throws(()=>reviewMaterials({requirement,lot:{...lot,received:200000}}),RangeError);
});
