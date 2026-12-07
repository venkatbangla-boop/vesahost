import {test} from 'node:test';
import assert from 'node:assert/strict';
import {recordEvidence,splitScope} from './evidence.mjs';
import {reviewCheckedShipment as review} from './checked.mjs';
const scope={orderId:'PO-X',revision:'R2',site:'TEST',sourceCheckId:'C2'};
const pack={id:'p2',scope,packedPieces:60,physicalCartons:2,cartons:[{id:'N7'},{id:'M7'}],packed:[{cartonId:'N7',quantity:40},{cartonId:'N7',quantity:10},{cartonId:'M7',quantity:10}]};
const record={invoiceRevision:'I2',reportedDispatched:50,heldIds:['M7']};
const evidence=recordEvidence(pack,'I2',['M7'],{inspection:'INS-1',seal:'SEAL-1',customs:'CUST-1',carrier:'CAR-1'});
test('mixed physical carton hold counts exact pieces and caps dispatch',()=>{
 const x=review(pack,{...record,evidence});
 assert.equal(x.heldPieces,10);assert.equal(x.notReportedDispatched,10);
 assert.throws(()=>review(pack,{...record,reportedDispatched:51}),/on hold/);
 assert.equal(splitScope(pack,['N7']).heldPieces,50);
 assert.throws(()=>splitScope(pack,['NO']),/not in the current packing/);
});
test('references do not verify customs, departure, or release',()=>{
 const x=review(pack,{...record,evidence});
 assert.deepEqual(Object.values(x.documents),Array(4).fill('Reference recorded · not verified'));
 assert.equal(x.release,'Not authorised');assert.equal(x.confirmedDeparted,null);
 assert.equal(x.customs,'Customs clearance not verified');
});
test('hold, PO/site, packing or invoice change detaches previous references',()=>{
 for(const [packing,draft] of [[pack,{...record,heldIds:[]}],[pack,{...record,invoiceRevision:'I3'}],[{...pack,id:'p3'},record],[{...pack,scope:{...scope,site:'ANOTHER'}},record]]){
  const x=review(packing,{...draft,evidence});assert.match(x.documents.carrier,/Out of date/);
 }
});
test('prior full-set acknowledgment does not cover a revised carton split',()=>{
 const ack={packingId:pack.id,invoiceRevision:'I2',reference:'ACK-2'};
 assert.equal(review(pack,{...record,ack}).invoiceStatus,'Current acknowledgment pending');
 assert.equal(review(pack,{...record,ack:{...ack,heldIds:['m7']}}).invoiceStatus,'Current acknowledgment recorded');
 assert.equal(splitScope(pack,['m7']).heldPieces,10);
 assert.throws(()=>splitScope(pack,['M7','m7']),/once/);
});
