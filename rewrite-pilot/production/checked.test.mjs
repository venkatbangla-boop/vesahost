import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reviewProductionMovement as review,sameMovement} from './checked.mjs';
const variant={style:'Polo',colour:'Navy',size:'M'};
const po={practice:true,orderId:'WO1',revision:'R2',site:'North',sourceCheckId:'check-R2',rows:[{...variant,quantity:60}]};
const input={lot:'LOT-A',line:'Line 1',transferId:'T1',variant,planned:15,cutAvailable:15,cutSent:15,sewOpening:0,sewReceived:20,sewGood:19,sewRejected:1,sewHeld:0,
 cutShift:'Night',sewShift:'Day',sentAt:'2026-12-07T23:50+06:00',receivedAt:'2026-12-08T08:00+06:00'};
test('local zero balances do not hide a five-piece transfer mismatch',()=>{
 const x=review(po,input);assert.equal(x.cuttingClosing,0);assert.equal(x.sewingClosing,0);
 assert.equal(x.difference,5);assert.equal(x.state,'Review: 5 pieces not matched');assert.equal(x.transferVerified,false);
 assert.equal(review(po,{...input,sewReceived:15,sewGood:14}).state,'Reported quantities match');
 assert.equal(review(po,{...input,sewReceived:15,sewGood:14}).packingReleased,false);
});
test('movement scope compares physical transfer, lot and exact variant',()=>{
 assert.equal(sameMovement(input,{...input,planned:20}),true);
 assert.equal(sameMovement(input,{...input,lot:'LOT-B'}),false);
 assert.throws(()=>review(po,{...input,variant:{...variant,size:'L'}}),/exact style/);
 assert.throws(()=>review(po,{...input,sewGood:21}),/exceed sewing availability/);
});
test('receiving before dispatch is blocked across offsets and shifts',()=>{
 assert.throws(()=>review(po,{...input,receivedAt:'2026-12-08T00:01+08:00'}),/cannot precede/);
 assert.throws(()=>review(po,{...input,receivedAt:'2027-02-30T00:01+06:00'}),/valid event date/);
 assert.doesNotThrow(()=>review(po,{...input,receivedAt:'2026-12-07T18:00Z'}));
});
test('current correction preserves the first mismatch; duplicates are idempotent and stale scope is rejected',async()=>{
 const {recordMovement,movementCopy,movementHistory}=await import('./movement-journal.mjs');
 const m=new Map(),s={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)},at='2026-12-08T02:30:00Z';
 const first={id:'OBS-1',at,source:'Cutting ticket',input};
 assert.throws(()=>recordMovement(s,po,{...first,at:'2026-12-08T01:59:00Z'}),/before it occurs/);
 assert.equal(recordMovement(s,po,first).result.difference,5);
 assert.equal(recordMovement(s,po,{...first,at:'2026-12-08T02:31:00Z'}).id,'OBS-1');
 assert.equal(movementHistory(s,po).length,1);
 const correction={id:'OBS-2',at,source:'Confirmed count reconciliation',input:{...input,sewReceived:15,sewGood:14},supersedes:'OBS-1'};
 assert.equal(recordMovement(s,po,correction).result.difference,0);
 assert.equal(movementCopy(s,po,'OBS-1').result.difference,5);
 assert.equal(movementCopy(s,po,'OBS-1').current,false);
 assert.equal(movementCopy(s,po,'OBS-2').result.transferVerified,false);
 assert.throws(()=>recordMovement(s,po,{...correction,id:'OBS-3'}),/current matching transfer/);
 assert.throws(()=>recordMovement(s,po,{...correction,id:'OBS-4',supersedes:'OBS-2',input:{...correction.input,lot:'Another'}}),/current matching transfer/);
 assert.throws(()=>movementCopy(s,{...po,site:'Other'},'OBS-1'),/do not match/);
});
test('downstream context is redacted, read-only, and withholds a superseded or stale movement',async()=>{
 const {recordMovement}=await import('./movement-journal.mjs');
 const {movementForWorkflow}=await import('./to-workflow.mjs');
 const map=new Map(),storage={getItem:k=>map.get(k),setItem:(k,v)=>map.set(k,v)};
 const at='2026-12-08T02:30:00Z';
 recordMovement(storage,po,{id:'old',at,source:'PRIVATE-SOURCE',input});
 const r=movementForWorkflow(storage,po,{id:'old',sourceCheckId:po.sourceCheckId});
 assert.equal(r.difference,5);assert.equal(r.applyToPlan,false);assert.equal(r.applyToPacking,false);assert.equal(r.release,false);
 assert.doesNotMatch(JSON.stringify(r),/PRIVATE-SOURCE/);
 recordMovement(storage,po,{id:'new',at,source:'PRIVATE-CORRECTION',supersedes:'old',input:{...input,sewReceived:15,sewGood:14}});
 const old=movementForWorkflow(storage,po,{id:'old',sourceCheckId:po.sourceCheckId});
 assert.match(old.state,/newer observation/);assert.equal(old.reportedReceived,undefined);
 const corrected=movementForWorkflow(storage,po,{id:'new',sourceCheckId:po.sourceCheckId});
 assert.equal(corrected.reportedReceived,15);assert.equal(corrected.release,false);
 assert.match(movementForWorkflow(storage,{...po,sourceCheckId:'new-po'},{id:'new',sourceCheckId:po.sourceCheckId}).state,/current checked PO/);
});
