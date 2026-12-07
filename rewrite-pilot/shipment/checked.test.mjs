import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reviewCheckedShipment as review} from './checked.mjs';
const pack={id:'pack-1',packedPieces:170,physicalCartons:2};
const draft={invoiceRevision:'R2',reportedDispatched:100,ack:{invoiceRevision:'R1',packingId:'pack-1',reference:'ACK-1'},gateIn:'2027-01-03T09:00Z',gateCutoff:'2027-01-03T09:00Z',vgm:'2027-01-03T08:00Z',vgmCutoff:'2027-01-03T07:00Z',vgmAccepted:true};
test('100 reported is not 100 departed; late VGM remains late with on-time gate-in',()=>{
 const x=review(pack,draft);
 assert.equal(x.notReportedDispatched,70);assert.equal(x.confirmedDeparted,null);assert.equal(x.remainingAgainstVerifiedDeparture,null);
 assert.equal(x.gateIn,'Recorded on time');assert.equal(x.vgm,'Late');assert.equal(x.release,'Not authorised');
});
test('invoice acknowledgment is bound to both invoice and packing revisions',()=>{
 assert.equal(review(pack,draft).invoiceStatus,'Current acknowledgment pending');
 const current={...draft,ack:{...draft.ack,invoiceRevision:'R2'}};
 assert.equal(review(pack,current).invoiceStatus,'Current acknowledgment recorded');
 assert.equal(review({...pack,id:'pack-2'},current).invoiceStatus,'Current acknowledgment pending');
});
test('missing cutoff, missing acceptance, invalid time and over-dispatch are distinct',()=>{
 assert.equal(review(pack,{...draft,gateCutoff:''}).gateIn,'Cutoff not recorded');
 assert.equal(review(pack,{...draft,vgmCutoff:draft.vgm,vgmAccepted:false}).vgm,'Acceptance not recorded');
 assert.throws(()=>review(pack,{...draft,vgm:'2027-02-30T12:00Z'}),/valid date/);
 assert.throws(()=>review(pack,{...draft,reportedDispatched:171}),/packed quantity/);
 assert.throws(()=>review(pack,{...draft,reportedDispatched:1.5}),/packed quantity/);
});
