import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reviewShipment,manifestKey} from './documents.mjs';
const scope={practice:true,orderId:'PRACTICE-01',shipmentId:'S1',revision:'R2'};
const row={style:'Practice tee',colour:'Navy',size:'M',quantity:60};
const carton={id:'Navy-07',pieces:60};
const source={orderId:scope.orderId,shipmentId:scope.shipmentId,poRevision:scope.revision,manifestKey:manifestKey([carton])};
const common={scope,order:[row],packed:[row],cartons:[carton],review:source,invoice:{revision:'V2'},ack:{...source,invoiceRevision:'V1'},
 reportedDispatched:20,gateIn:'2026-12-07T15:00:00+06:00',gateCutoff:'2026-12-07T18:00:00+06:00',
 vgm:'2026-12-07T14:00:00+06:00',vgmCutoff:'2026-12-07T12:00:00+06:00',vgmAccepted:false};
test('V1 acknowledgment, 20 dispatched and timely gate-in do not confirm departure',()=>{
 const out=reviewShipment(common);
 assert.equal(out.invoiceStatus,'Current acknowledgment pending');assert.equal(out.gateIn,'Recorded on time');assert.equal(out.vgm,'Late');
 assert.equal(out.reportedDispatched,20);assert.equal(out.notReportedDispatched,40);assert.equal(out.departure,'Departure not verified');
});
test('same totals and renamed carton no longer reuse prior packing review',()=>{
 const out=reviewShipment({...common,cartons:[{...carton,id:'Navy-08'}]});
 assert.equal(out.planStatus,'Quantities match');assert.equal(out.packingReview,'Current packing needs review');
});
test('current acknowledgment needs scope and cutoff comparison uses exact instants',()=>{
 const out=reviewShipment({...common,ack:{...source,invoiceRevision:'V2'},vgm:'2026-12-07T06:00:00Z'});
 assert.equal(out.invoiceStatus,'Current acknowledgment recorded');assert.equal(out.vgm,'Acceptance not recorded');assert.equal(out.release,'Not authorised');
 assert.throws(()=>reviewShipment({...common,reportedDispatched:61}),RangeError);
 assert.throws(()=>reviewShipment({...common,cartons:[carton,{...carton,id:' navy-07 '}]}),TypeError);
});
