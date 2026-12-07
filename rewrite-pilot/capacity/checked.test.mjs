import {test} from 'node:test';
import assert from 'node:assert/strict';
import {capacityDates,checkWeeklyCapacity as check} from './checked.mjs';
const po={practice:true,orderId:'X',revision:'R2',site:'A',sourceCheckId:'check2',rows:[{quantity:30000}]};
const input={line:'Line 1',start:'2026-12-07',requested:30000,basis:'Reviewed in practice',rate:10000,rateReference:'RATE-2',commitmentsKnown:true,
 days:Array.from({length:7},(_,i)=>({minutes:i<5?480:0,downtime:0,allocated:0}))};
test('two independent practice proposals can both fit without reserving 30,000 each',()=>{
 const first=check(po,input),second=check(po,input);
 assert.equal(first.total,50000);assert.equal(second.available,50000);
 assert.equal(first.proposalAllowed,true);assert.equal(second.booked,false);assert.equal(second.reserved,false);
});
test('recorded practice commitments reduce remaining and never silently reduce a 30,000 request',()=>{
 const days=input.days.map((d,i)=>({...d,allocated:i<3?10000:0}));
 const x=check(po,{...input,days});assert.equal(x.committed,30000);assert.equal(x.available,20000);
 assert.equal(x.shortfall,10000);assert.equal(x.requested,30000);assert.equal(x.proposalAllowed,false);
});
test('working minute adjustment is per day; unknown commitments and rate remain visibly unknown',()=>{
 const days=input.days.map((d,i)=>({...d,downtime:i===1?120:0}));
 assert.equal(check(po,{...input,days}).total,47500);
 assert.equal(check(po,{...input,commitmentsKnown:false}).available,null);
 assert.equal(check(po,{...input,rate:null}).total,null);
 assert.throws(()=>check(po,{...input,days:days.map((d,i)=>({...d,downtime:i===6?1:d.downtime}))}),/Check planned minutes/);
});
test('nonworking-day allocation is flagged; dates use a real calendar',()=>{
 const days=input.days.map((d,i)=>({...d,allocated:i===6?2:0}));
 assert.match(check(po,{...input,days}).state,/exceeds/);
 assert.throws(()=>capacityDates('2027-02-29'),/valid start date/);
 assert.equal(capacityDates('2028-02-28')[1],'2028-02-29');
});
test('proposal copies freeze source evidence and never create a commitment',async()=>{
 const {saveCapacityProposal,openCapacityProposal,capacityProposalVersions}=await import('./checked-copies.mjs');
 const map=new Map(),s={getItem:key=>map.get(key),setItem:(key,value)=>map.set(key,value)},at='2026-12-07T22:30:00Z';
 assert.equal(saveCapacityProposal(s,po,{...input,privateFee:'OMIT'},at),1);
 assert.equal(saveCapacityProposal(s,po,{...input,rate:11000},at),2);
 assert.equal(openCapacityProposal(s,po,1).result.total,50000);
 assert.equal(openCapacityProposal(s,po,2).result.total,55000);
 assert.equal(openCapacityProposal(s,po,1).result.booked,false);
 assert.doesNotMatch([...map.values()][0],/OMIT/);
 assert.deepEqual(capacityProposalVersions(s,{...po,sourceCheckId:'other'}),[]);
 assert.throws(()=>openCapacityProposal(s,{...po,site:'B'},1),/do not match/);
 assert.throws(()=>saveCapacityProposal(s,po,{...input,rate:null},at),/missing evidence/);
});
test('T&A sees a redacted current proposal without applying rates, and rejects superseded or revised scope',async()=>{
 const {saveCapacityProposal}=await import('./checked-copies.mjs');
 const {capacityForPlan}=await import('./to-plan.mjs');
 const m=new Map(),s={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};
 const at='2026-12-07T22:35:00Z',ref={sourceCheckId:po.sourceCheckId,version:1};
 saveCapacityProposal(s,po,input,at);
 const current=capacityForPlan(s,po,ref);
 assert.equal(current.basis,'Reviewed in practice');
 assert.equal(current.asOf,at);assert.equal(current.booked,false);assert.equal(current.applyRate,false);
 assert.doesNotMatch(JSON.stringify(current),/RATE-2/);
 assert.match(capacityForPlan(s,{...po,revision:'R3',sourceCheckId:'check3'},ref).state,/current PO/);
 saveCapacityProposal(s,po,{...input,line:'Line 3'},at);
 assert.equal(capacityForPlan(s,po,ref).version,1);
 saveCapacityProposal(s,po,{...input,line:'line 1',rate:11000},at);
 assert.match(capacityForPlan(s,po,ref).state,/newer proposal/);
 assert.equal(capacityForPlan(s,po,{...ref,version:3}).rate,11000);
});
