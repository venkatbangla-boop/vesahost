import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reviewProductionMovement as review,sameMovement} from './checked.mjs';
const variant={style:'Polo',colour:'Navy',size:'M'};
const po={practice:true,orderId:'WO1',revision:'R2',site:'North',sourceCheckId:'check-R2',rows:[{...variant,quantity:60}]};
const input={lot:'LOT-A',transferId:'T1',variant,planned:15,cutAvailable:15,cutSent:15,sewOpening:0,sewReceived:20,sewGood:19,sewRejected:1,sewHeld:0,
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
