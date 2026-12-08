import test from 'node:test';import assert from 'node:assert/strict';
import {checkedFreight,saveFreight,openFreight,freightRows} from './checked.mjs';
const po={practice:true,sourceCheckId:'active',orderId:'PO-1',revision:'R2'};
const q={revision:'Q1',currency:'USD',rateUnit:'Per container',chargeScope:'Main freight only',amount:'1000',validThrough:'2026-12-02T18:30Z'};
const e={poRevision:'R2',shipment:'S1',packing:'PACK-V2',quoteId:'A',revision:'Q1',at:'2026-12-02T18:15Z',source:'PRIVATE'};
const input={shipment:'S1',packing:'PACK-V2',revision:'F1',lane:'Port A → Port B',mode:'Sea',equipment:'40 ft',asOf:'2026-12-02T18:30Z',
 quotes:[q,{...q,amount:'1100'}],evidence:e,cutoffs:[{}, {},{due:'2026-12-02T17:00Z',actual:'2026-12-02T18:00Z'}]};
test('offset equality, exact expiry, expired not renewed by carrier evidence',()=>{
 const a=checkedFreight(po,input);
 assert.deepEqual(a,checkedFreight(po,{...input,asOf:'2026-12-03T00:30+06:00'}));
 assert.equal(a.rows[0].status,'Valid in practice');assert.equal(a.checks[2].status,'Late');
 const b=checkedFreight(po,{...input,asOf:'2026-12-03T00:31+06:00'});
 assert.equal(b.rows[0].booking,'No current rate');assert.match(b.history,/on file/);
 assert.equal(b.execution,'No carrier booking submitted');
});
test('mismatched packing, quote or PO never qualifies written evidence; unknown differs from zero',()=>{
 for(const update of [{packing:'PACK-V1'},{poRevision:'R1'},{revision:'OLD'}]){
  const out=checkedFreight(po,{...input,evidence:{...e,...update}});
  assert.match(out.history,/different PO/);assert.equal(out.rows[0].booking,'Written evidence pending');
 }
 assert.equal(checkedFreight(po,{...input,quotes:[q,{...q,amount:''}]}).differences,null);
 assert.equal(checkedFreight(po,{...input,quotes:[q,{...q,amount:'0'}]}).rows[1].amountCents,0);
 assert.doesNotMatch(JSON.stringify(freightRows(checkedFreight(po,input))),/PRIVATE|1000|1100/);
});
test('frozen history is isolated by PO source and cannot overwrite revisions',()=>{
 const a=new Map(),s={getItem:k=>a.get(k),setItem:(k,v)=>a.set(k,v)};
 saveFreight(s,po,input);assert.throws(()=>saveFreight(s,po,{...input,revision:'f1'}),/new review/);
 assert.throws(()=>openFreight(s,{...po,sourceCheckId:'other'},1),/saved/);
 assert.equal(openFreight(s,po,1).result.rows[0].status,'Valid in practice');
});
