import test from 'node:test';import assert from 'node:assert/strict';
import {paymentReview,paymentRows,savePayment,openPayment} from './checked.mjs';
const po={practice:true,sourceCheckId:'check',revision:'R1',orderId:'PO-1'},c={lcRevision:'LC-R1',invoice:'I-R1',shipment:'S-R1',currency:'USD'};
const credit={...c,kind:'Final credit on evidence',at:'2026-10-15',known:'2026-10-16',reference:'PRIVATE-CREDIT',amount:'1200'};
const input={...c,revision:'PAY-1',lc:'PRIVATE-LC',face:'5000',cutoff:'2026-10-12',effective:'2026-10-01',known:'2026-10-01',
 statedDue:'2026-10-10',trigger:'2026-10-01',tenor:'9',events:[credit]};
test('effective and known cutoffs withhold later credit',()=>{
 assert.equal(paymentReview(po,input).open,500000);
 assert.equal(paymentReview(po,{...input,cutoff:'2026-10-15'}).open,500000);
 assert.equal(paymentReview(po,{...input,cutoff:'2026-10-16'}).open,380000);
});
test('unmatched currency, advice and fees never act as credits; due-date conflict is explicit',()=>{
 const events=[{...credit,currency:'EUR'},{...credit,kind:'Pre-credit advice',reference:'P'},{...credit,kind:'Bank fee on evidence',reference:'F',amount:'25'}];
 const r=paymentReview(po,{...input,events,cutoff:'2026-10-16',statedDue:'2026-10-11'});
 assert.equal(r.open,500000);assert.equal(r.fees,2500);assert.equal(r.preAdvice,120000);assert.equal(r.unmatched,1);
 assert.equal(r.dueState,'Due dates disagree');assert.equal(r.status,'Review due date');
 assert.doesNotMatch(JSON.stringify(paymentRows(r)),/1200|5000|PRIVATE/);
});
test('amendments only enter after known date; frozen views cannot overwrite or cross PO',()=>{
 const a=new Map(),s={getItem:k=>a.get(k),setItem:(k,v)=>a.set(k,v)};
 const amendment={...credit,kind:'Amount amendment on evidence',reference:'A',amount:'6000',known:'2026-10-17'};
 const first={...input,events:[credit,amendment],cutoff:'2026-10-16'};
 assert.equal(paymentReview(po,first).open,380000);assert.equal(paymentReview(po,{...first,cutoff:'2026-10-17'}).open,480000);
 savePayment(s,po,first);assert.throws(()=>savePayment(s,po,{...first,revision:'pay-1'}),/new review/);
 assert.equal(openPayment(s,po,1).result.open,380000);
 assert.throws(()=>openPayment(s,{...po,sourceCheckId:'other'},1),/saved/);
});
