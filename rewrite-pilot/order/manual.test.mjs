import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkManualOrder} from './manual.mjs';
import {makePlanningReference} from './snapshot.mjs';
const form={orderId:'TRY-PO-02',revision:'R1',site:'Practice Site B'};
const time={id:'practice-manual-test',checkedAt:'2026-12-07T00:00:00Z'};
const lines=[
 {style:'Polo',colour:'White',size:'M',original:30,entered:25},
 {style:'Polo',colour:'White',size:'L',original:20,entered:25},
 {style:'Polo',colour:'Navy',size:'M',original:15,entered:15},
 {style:'Tee',colour:'Navy',size:'M',original:35,entered:35}
];
test('multi-variant order is checked separately even when both totals are 100',()=>{
 const {copy,review}=checkManualOrder(form,lines,time);
 assert.equal(copy.original.reduce((n,x)=>n+x.quantity,0),100);
 assert.equal(copy.draft.reduce((n,x)=>n+x.quantity,0),100);
 assert.deepEqual(review.differences.map(x=>[x.style,x.colour,x.size,x.difference]),[['Polo','White','M',-5],['Polo','White','L',5]]);
 assert.equal(makePlanningReference(copy,{...form,rows:copy.original}).reference,null);
});
test('a corrected variant set supports a scoped practice draft, not a mismatched new revision',()=>{
 const {copy}=checkManualOrder(form,lines.map(l=>({...l,entered:l.original})),time);
 assert.equal(makePlanningReference(copy,{...form,rows:copy.original}).state,'Draft planning reference');
 assert.equal(makePlanningReference(copy,{...form,site:'Different site',rows:copy.original}).reference,null);
});
test('duplicate lookalikes, incomplete fields and negative quantities fail safely',()=>{
 assert.throws(()=>checkManualOrder(form,[...lines,{...lines[0],colour:' WHITE '}],time),/only once/);
 assert.throws(()=>checkManualOrder({...form,site:''},lines,time),/factory site/);
 assert.throws(()=>checkManualOrder(form,[{...lines[0],entered:-1}],time),/whole piece/);
});
