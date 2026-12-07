import {test} from 'node:test';
import assert from 'node:assert/strict';
import {addCompletion,compareActuals,compareRecovery} from './progress.mjs';
const basis={practice:true,orderId:'PRACTICE-01',revision:'R2',site:'Practice factory',sourceCheckId:'review-2'};
const plan={basis,tasks:[{id:'ship',plannedEnd:'2026-12-10'}]};
test('reported actual stays separate from plan and does not leak into earlier report',()=>{
 const records=addCompletion(plan,[],{milestone:'ship',actual:'2026-12-12',known:'2026-12-13',source:'Practice log'});
 assert.equal(compareActuals(plan,records,{asOf:'2026-12-12'})[0].actual,null);
 const row=compareActuals(plan,records,{asOf:'2026-12-13'})[0];
 assert.equal(row.actual.kind,'Reported in practice');assert.equal(row.calendarDaysLate,2);
 assert.equal(plan.tasks[0].plannedEnd,'2026-12-10');
});
test('future actuals block and later correction preserves dated history',()=>{
 assert.throws(()=>addCompletion(plan,[],{milestone:'ship',actual:'2026-12-13',known:'2026-12-12',source:'Practice log'}),TypeError);
 const prior=addCompletion(plan,[],{milestone:'ship',actual:'2026-12-11',known:'2026-12-12',source:'Initial report'});
 const next=addCompletion(plan,prior,{milestone:'ship',actual:'2026-12-12',known:'2026-12-13',source:'Correction'});
 assert.equal(prior.length,1);assert.equal(compareActuals(plan,next,{asOf:'2026-12-12'})[0].actual.actual,'2026-12-11');
 assert.equal(compareActuals({...plan,basis:{...basis,revision:'R3'}},next,{asOf:'2026-12-13'})[0].actual,null);
});
test('same 10,000 pieces, split costs $700 extra, advances partial quantity four days and finishes two days later',()=>{
 const alternatives=[{id:'Split',legs:[{quantity:9200,date:'2026-12-10',costCents:65000},{quantity:800,date:'2026-12-16',costCents:45000}]},
 {id:'Wait',legs:[{quantity:10000,date:'2026-12-14',costCents:40000,scopeReviewed:true,cutoffsMet:false,carrierRecorded:true}]}];
 const [split,wait]=compareRecovery({quantity:10000,alternatives});
 assert.equal(split.incrementalCents-wait.incrementalCents,70000);
 assert.equal(split.firstQuantity,9200);assert.equal(split.firstDate,'2026-12-10');assert.equal(split.finalDate,'2026-12-16');assert.equal(wait.finalDate,'2026-12-14');
 assert.equal(wait.readiness,'Needs review');assert.equal(wait.booked,false);assert.equal(split.booked,false);
 assert.throws(()=>compareRecovery({quantity:9999,alternatives}),RangeError);
});
