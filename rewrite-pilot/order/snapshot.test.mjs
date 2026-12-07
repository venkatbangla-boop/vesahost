import {test} from 'node:test';
import assert from 'node:assert/strict';
import {freezeCheck,reopenCheck,makePlanningReference} from './snapshot.mjs';
const row=(size,quantity)=>({style:'Practice tee',colour:'Navy',size,quantity});
const source={orderId:'PRACTICE-01',revision:'R1',site:'Practice factory',rows:[row('M',30),row('L',30)]};
const opts={id:'check-1',checkedAt:'2026-12-07T09:00:00Z'};
test('reopening preserves an original source even after changes to the live draft',()=>{
 const entered=[row('M',31),row('L',29)];
 const copy=freezeCheck(source,entered,opts);
 entered[0].quantity=30;
 assert.equal(reopenCheck(copy).original[0].quantity,30);
 assert.equal(reopenCheck(copy).draft[0].quantity,31);
 assert.equal(makePlanningReference(copy,source).state,'Review differences');
});
test('planning reference is explicit draft only and blocks stale revisions and changed rows',()=>{
 const copy=freezeCheck(source,source.rows,opts);
 assert.equal(makePlanningReference(copy,{...source,revision:'R2'}).reference,null);
 assert.equal(makePlanningReference(copy,{...source,rows:[row('M',29),row('L',31)]}).reference,null);
 const ready=makePlanningReference(copy,source);
 assert.equal(ready.state,'Draft planning reference');
 assert.equal(ready.reference.practice,true);
 assert.equal(ready.reference.release,undefined);
 assert.equal(ready.reference.sourceCheckId,'check-1');
});
test('malformed copied records never reopen as accepted',()=>{
 assert.throws(()=>reopenCheck({format:2,practice:false}),TypeError);
 assert.throws(()=>freezeCheck(source,[],opts),TypeError);
});
