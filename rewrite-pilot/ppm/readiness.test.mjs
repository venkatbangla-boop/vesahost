import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reviewMeeting} from './readiness.mjs';
const basis={practice:true,orderId:'PRACTICE-01',revision:'R2',site:'Practice factory',sourceCheckId:'source-1',quantity:1000};
const all={sample:'Passed in practice',materials:'Passed in practice',measurements:'Passed in practice',safety:'Passed in practice'};
const input={basis,active:basis,criteria:all,quantity:800,recorded:'GO',at:'2026-12-07T09:00:00Z'};
test('historical GO and pending approval show HOLD',()=>{
 const actual=reviewMeeting({...input,criteria:{...all,sample:'Pending'}});
 assert.equal(actual.recorded,'GO');assert.equal(actual.readiness,'HOLD');assert.equal(actual.release,'Not authorised');
});
test('approval cannot carry to another PO revision, site, source copy or larger order quantity',()=>{
 for(const patch of [{revision:'R3'},{site:'Other'},{sourceCheckId:'source-2'},{quantity:1100}]){
  assert.equal(reviewMeeting({...input,active:{...basis,...patch}}).readiness,'HOLD');
 }
});
test('condition sets a strict quantity, authority and expiry boundary',()=>{
 const condition={by:'Practice reviewer',reason:'Synthetic condition',limit:800,expires:'2026-12-07T10:00:00Z'};
 const trial={...input,recorded:'Conditional GO',condition};
 assert.equal(reviewMeeting(trial).readiness,'Conditional in practice');
 assert.equal(reviewMeeting({...trial,quantity:801}).readiness,'HOLD');
 assert.equal(reviewMeeting({...trial,at:condition.expires}).readiness,'HOLD');
 assert.equal(reviewMeeting({...trial,condition:{...condition,by:''}}).readiness,'HOLD');
});
test('ready practice flow never authorises production',()=>{
 assert.equal(reviewMeeting(input).readiness,'Ready in practice');
 assert.equal(reviewMeeting(input).release,'Not authorised');
});
