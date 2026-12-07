import {test} from 'node:test';
import assert from 'node:assert/strict';
import {saveShipmentDraft,openShipmentDraft,shipmentDraftVersions} from './draft-copies.mjs';
import {reviewCheckedShipment} from './checked.mjs';
const store=()=>{const m=new Map();return {getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};};
const pack={id:'demo-1',scope:{orderId:'X',revision:'R1',site:'A',sourceCheckId:'y'},packedPieces:60,physicalCartons:2};
const old={invoiceRevision:'R1',reportedDispatched:20,ack:{packingId:pack.id,invoiceRevision:'R1',reference:'private'},unrelatedSecret:'omit'};
const at='2026-12-07T22:00:00Z';
test('append-only draft snapshots reopen unchanged with private fields allowlisted',()=>{
 const s=store();
 assert.equal(saveShipmentDraft(s,pack,old,at),1);
 assert.equal(saveShipmentDraft(s,pack,{...old,invoiceRevision:'R2',reportedDispatched:30},at),2);
 assert.equal(shipmentDraftVersions(s,pack).length,2);
 assert.equal(openShipmentDraft(s,pack,1).reportedDispatched,20);
 assert.equal(openShipmentDraft(s,pack,1).unrelatedSecret,undefined);
 assert.equal(reviewCheckedShipment(pack,openShipmentDraft(s,pack,2)).invoiceStatus,'Current acknowledgment pending');
});
test('draft cannot reopen against another site or equal-total replacement packing ID',()=>{
 const s=store();saveShipmentDraft(s,pack,old,at);
 assert.throws(()=>openShipmentDraft(s,{...pack,scope:{...pack.scope,site:'B'}},1),/do not match/);
 assert.throws(()=>openShipmentDraft(s,{...pack,id:'demo-2'},1),/Select a saved draft/);
});
