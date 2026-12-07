import {test} from 'node:test';
import assert from 'node:assert/strict';
import {freezeCheck} from '../order/snapshot.mjs';
import {buildDraftPlan,sewingDays} from './plan.mjs';
const row={style:'Practice tee',colour:'Navy',size:'M',quantity:61};
const active={orderId:'PRACTICE-01',site:'Practice factory',revision:'R2',rows:[row]};
const saved=freezeCheck(active,active.rows,{id:'test',checkedAt:'2026-12-07T09:00:00Z'});
const steps=[{id:'fabric',label:'Fabric ready',days:2,after:[]},{id:'sample',label:'Sample review',days:1,after:[]},{id:'sew',label:'Sewing',days:sewingDays(61,30),after:['fabric','sample']},{id:'inspect',label:'Inspection',days:1,after:['sew']}];
const input={saved,active,steps,start:'2026-12-07',shipTarget:'2026-12-14',weekdays:[1,2,3,4,5],holidays:['2026-12-09']};
test('dependencies, inclusive working dates, holiday, late target and slack',()=>{
 const plan=buildDraftPlan({...input,shipTarget:'2026-12-13'});
 assert.deepEqual(plan.tasks.map(t=>[t.plannedStart,t.plannedEnd,t.floatWorkdays]),[
 ['2026-12-07','2026-12-08',0],['2026-12-07','2026-12-07',1],['2026-12-10','2026-12-14',0],['2026-12-15','2026-12-15',0]]);
 assert.equal(plan.calendarDaysLate,2);assert.equal(plan.basis.revision,'R2');assert.equal(plan.tasks[3].actual,null);
});
test('stale PO never replaces current basis',()=>assert.deepEqual(buildDraftPlan({...input,active:{...active,revision:'R3'}}),{state:'Out of date',tasks:[],finish:null}));
test('unknown sewing rate withholds finish, not the completed fabric calculation',()=>{
 const plan=buildDraftPlan({...input,steps:steps.map(t=>t.id==='sew'?{...t,days:sewingDays(61,null)}:t)});
 assert.equal(plan.state,'Needs duration');assert.equal(plan.finish,null);assert.equal(plan.tasks[0].plannedEnd,'2026-12-08');assert.equal(plan.tasks[3].plannedEnd,null);
});
test('no rollover dates, bad rates, missing/cyclic dependencies or calendars without work',()=>{
 assert.throws(()=>buildDraftPlan({...input,start:'2026-02-30'}),TypeError);
 assert.throws(()=>sewingDays(61,0),TypeError);
 assert.throws(()=>buildDraftPlan({...input,weekdays:[]}),TypeError);
 assert.throws(()=>buildDraftPlan({...input,steps:[{...steps[0],after:['fabric']}]}),TypeError);
 assert.throws(()=>buildDraftPlan({...input,steps:[steps.at(-1)]}),TypeError);
});
test('reported delay moves dependent estimates, not a parallel branch or the original plan',()=>{
 const baseline=buildDraftPlan(input);
 const forecast=buildDraftPlan({...input,reported:{fabric:'2026-12-10'}});
 assert.equal(baseline.finish,'2026-12-15');
 assert.equal(forecast.finish,'2026-12-16');
 assert.equal(forecast.tasks.find(t=>t.id==='sample').plannedEnd,'2026-12-07');
 assert.equal(forecast.tasks.find(t=>t.id==='fabric').plannedStart,null);
 assert.equal(forecast.tasks.find(t=>t.id==='sew').plannedStart,'2026-12-11');
});
test('conflicting dated reports cannot produce a new forecast, even across an unreported stage',()=>{
 assert.throws(()=>buildDraftPlan({...input,reported:{fabric:'2026-12-10',inspect:'2026-12-09'}}),/conflict/);
});
