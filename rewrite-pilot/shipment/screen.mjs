import {reviewShipment,manifestKey} from './documents.mjs';
import {practiceOrder} from '../order/practice.mjs';
const el=id=>document.getElementById(id);
const scope={practice:true,orderId:'PRACTICE-01',revision:'R2',shipmentId:'S1'};
const rows=practiceOrder().rows;
const recorded={orderId:scope.orderId,shipmentId:scope.shipmentId,poRevision:scope.revision,manifestKey:manifestKey([{id:'Navy-07',pieces:60}])};
const time=hour=>'2026-12-07T'+hour+':00:00+06:00';
el('shipment').addEventListener('submit',event=>{
 event.preventDefault();
 try{
  const result=reviewShipment({scope,order:rows,packed:rows,cartons:[{id:el('carton').value,pieces:60}],review:recorded,
   invoice:{revision:el('invoice').value},ack:{...recorded,invoiceRevision:'V1'},reportedDispatched:el('reported').valueAsNumber,
   gateIn:time(15),gateCutoff:time(18),vgm:el('vgm').value?time(el('vgm').value):null,vgmCutoff:time(12),vgmAccepted:false});
  const output={total:result.ordered+' / '+result.packed,dispatch:result.reportedDispatched,remaining:result.notReportedDispatched,
   'pack-status':result.packingReview,'invoice-status':result.invoiceStatus,'gate-status':result.gateIn,'vgm-status':result.vgm,
   customs:result.customs,departure:result.departure,release:result.release};
  for(const [key,value] of Object.entries(output))el(key).textContent=value;
  el('report').hidden=false;el('notice').textContent='';el('report-title').focus();
 }catch(error){el('report').hidden=true;el('notice').textContent=error.message;}
});
el('shipment').addEventListener('input',()=>{el('report').hidden=true;el('notice').textContent='';});
el('print').addEventListener('click',()=>{if(!el('report').hidden)window.print();});
