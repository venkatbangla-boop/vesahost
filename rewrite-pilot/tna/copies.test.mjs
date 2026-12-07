import {test} from 'node:test';
import assert from 'node:assert/strict';
import {makePlanCopy,validateCopy,reportRows,putPlanCopy,planCopies} from './copies.mjs';
const basis={practice:true,orderId:'PRACTICE-01',revision:'R2',site:'Practice factory',sourceCheckId:'copy-1'};
const base={basis,finish:'2026-12-10',tasks:[{id:'ship',label:'Shipment',plannedEnd:'2026-12-10'}]};
const run={basis,finish:'2026-12-12',tasks:[{id:'ship',label:'Shipment',plannedEnd:'2026-12-12'}]};
const events=[{basis,milestone:'ship',actual:'2026-12-12',known:'2026-12-13',source:'PRIVATE NOTE'}];
const parameters={id:'one',at:'2026-12-13T09:00:00Z',baseline:base,forecast:run,events,readings:{start:'2026-12-07',target:'2026-12-10',rate:'30'}};
class Memory extends Map{get length(){return this.size;}key(i){return [...this.keys()][i];}getItem(k){return this.get(k)??null;}setItem(k,v){this.set(k,v);}}
test('saving copies preserves unmodified baseline, distinct forecast and report privacy',()=>{
 const store=new Memory(),copy=makePlanCopy(parameters);putPlanCopy(store,copy);
 const reopened=planCopies(store,basis)[0];
 assert.equal(reopened.baseline.finish,'2026-12-10');assert.equal(reopened.forecast.finish,'2026-12-12');
 assert.deepEqual(reportRows(reopened.baseline,reopened.forecast,reopened.events)[0],{milestone:'Shipment',plannedEnd:'2026-12-10',forecastEnd:'2026-12-12',reportedEnd:'2026-12-12',calendarDaysLate:2});
 assert.throws(()=>putPlanCopy(store,copy),Error);assert.equal(store.size,1);
});
test('same revision but a different source copy, or later revision, cannot reopen it',()=>{
 const copy=makePlanCopy(parameters);
 assert.throws(()=>validateCopy(copy,{...basis,sourceCheckId:'copy-2'}),TypeError);
 assert.throws(()=>validateCopy(copy,{...basis,revision:'R3'}),TypeError);
});
