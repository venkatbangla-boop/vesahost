import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reviewQuotes} from './quotes.mjs';
const base={revision:'V1',lane:'Practice lane',mode:'Sea',equipment:'40 ft',currency:'USD',rateUnit:'per container',chargeScope:'Main freight',validThrough:'2026-12-02T23:59:59Z'};
const q1={...base,id:'A',amountCents:100000},q2={...base,id:'B',amountCents:110000};
const input={quotes:[q1,q2],shipment:{practice:true,poRevision:'R2',shipmentId:'S1'},asOf:'2026-12-02T18:30:00Z'};
test('same instant across two offsets inherits issuer quote validity',()=>{
 assert.deepEqual(reviewQuotes(input),reviewQuotes({...input,asOf:'2026-12-03T00:30:00+06:00'}));
 assert.deepEqual(reviewQuotes(input).differences.map(q=>q.extraCents),[0,10000]);
 assert.equal(reviewQuotes({...input,asOf:'2026-12-03T00:00:00Z'}).rows[0].status,'Expired');
});
test('currency, scope and unknown charges are not normalized or ranked by guess',()=>{
 for(const q of [{...q2,currency:'EUR'},{...q2,chargeScope:'All-in'},{...q2,amountCents:null}])assert.equal(reviewQuotes({...input,quotes:[q1,q]}).differences,null);
});
test('later booking evidence does not reactivate expired quote; PO revision must match',()=>{
 const evidence={poRevision:'R2',shipmentId:'S1',quoteId:'A',quoteRevision:'V1',recordedAt:'2026-12-02T18:00:00Z',source:'Practice carrier letter'};
 assert.equal(reviewQuotes({...input,evidence}).rows[0].booking,'Written practice evidence recorded');
 assert.equal(reviewQuotes({...input,evidence,shipment:{...input.shipment,poRevision:'R3'}}).rows[0].booking,'Written evidence pending');
 assert.equal(reviewQuotes({...input,evidence,asOf:'2026-12-03T00:00:01Z'}).rows[0].booking,'No current rate');
});
