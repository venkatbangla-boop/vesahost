import {compareOrder} from '../order/order.mjs';

function manifestKey(cartons){
 if(!Array.isArray(cartons)||!cartons.length)throw new TypeError('Enter the physical carton list.');
 const ids=cartons.map(box=>{
  if(typeof box.id!=='string'||!box.id.trim()||!Number.isSafeInteger(box.pieces)||box.pieces<0)throw new TypeError('Enter physical carton IDs and quantities.');
  return [box.id.trim().toLowerCase(),box.pieces];
 }).sort(([a],[b])=>a>b?1:a<b?-1:0);
 if(new Set(ids.map(row=>row[0])).size!==ids.length)throw new TypeError('Duplicate physical carton ID.');
 return JSON.stringify(ids);
}
function time(iso){
 const parsed=Date.parse(iso);
 if(typeof iso!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(Z|[+-]\d{2}:\d{2})$/.test(iso)||!Number.isFinite(parsed))throw new TypeError('Use dated events with a time-zone offset.');
 return parsed;
}
function deadline(evidence,cutoff,accepted){
 if(!evidence)return 'Not recorded';
 const met=time(evidence)<=time(cutoff);
 if(!met)return 'Late';
 return accepted?'Recorded on time':'Acceptance not recorded';
}
export function reviewShipment({scope,order,packed,cartons,review,invoice,ack,reportedDispatched,gateIn,gateCutoff,vgm,vgmCutoff,vgmAccepted}){
 if(scope?.practice!==true||!scope.revision||!scope.orderId||!scope.shipmentId)throw new TypeError('Select the practice order and shipment revision.');
 const quantities=compareOrder(order,packed), key=manifestKey(cartons);
 const orderTotal=order.reduce((sum,row)=>sum+row.quantity,0),packedTotal=packed.reduce((sum,row)=>sum+row.quantity,0);
 if(!Number.isSafeInteger(reportedDispatched)||reportedDispatched<0||reportedDispatched>Math.min(orderTotal,packedTotal))throw new RangeError('Reported dispatch exceeds the packed or ordered quantity.');
 if(cartons.reduce((sum,box)=>sum+box.pieces,0)!==packedTotal)throw new TypeError('Carton quantities do not match the packing list.');
 const same=record=>record?.orderId===scope.orderId&&record?.poRevision===scope.revision&&record?.shipmentId===scope.shipmentId;
 const packingReview=same(review)&&review.manifestKey===key&&quantities.status==='Quantities match';
 const invoiceReviewed=same(ack)&&invoice?.revision===ack.invoiceRevision&&ack.manifestKey===key;
 return {ordered:orderTotal,packed:packedTotal,reportedDispatched,notReportedDispatched:Math.max(0,orderTotal-reportedDispatched),
  planStatus:quantities.status,packingReview:packingReview?'Practice review recorded':'Current packing needs review',
  invoiceStatus:invoiceReviewed?'Current acknowledgment recorded':'Current acknowledgment pending',
  gateIn:deadline(gateIn,gateCutoff,true),vgm:deadline(vgm,vgmCutoff,vgmAccepted===true),
  departure:'Departure not verified',customs:'Customs clearance not verified',release:'Not authorised'};
}
export {manifestKey};
