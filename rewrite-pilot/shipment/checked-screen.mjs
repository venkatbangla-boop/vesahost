import {transferKey} from '../order/practice.mjs';
import {manualHandoffKey,readManualHandoff} from '../order/manual-handoff.mjs';
import {packingTransferPointer,readPackingTransfer} from '../packing/shipment-transfer.mjs';
import {reviewCheckedShipment} from './checked.mjs';
const el=id=>document.getElementById(id);
const node=(tag,value)=>Object.assign(document.createElement(tag),{textContent:String(value)});
const id=new URLSearchParams(location.search).get('packing');
function load(){
 try{
  const candidate=JSON.parse(sessionStorage.getItem(transferKey)??'null');
  const current=candidate?.kind==='manual-po'?readManualHandoff(localStorage,candidate.sourceCheckId):null;
  const pack=readPackingTransfer(localStorage,{id,current});
  el('scope').textContent=[pack.scope.orderId,pack.scope.revision,pack.scope.site,pack.packedPieces+' packed pieces',pack.physicalCartons+' cartons'].join(' · ');
  el('entry').hidden=false;el('dispatched').max=pack.packedPieces;
  return pack;
 }catch{
  el('entry').hidden=true;el('report').hidden=true;
  el('scope').textContent='Open Shipment from the current Packing check.';
  if(id)el('notice').textContent='This packing list is no longer current. Reopen it from Packing.';
  return null;
 }
}
load();
const date=id=>el(id).value?el(id).value+'Z':'';
el('entry').addEventListener('input',()=>{el('report').hidden=true;el('notice').textContent='';});
el('entry').addEventListener('submit',event=>{
 event.preventDefault();el('report').hidden=true;el('notice').textContent='';
 const pack=load();if(!pack)return;
 try{
  const result=reviewCheckedShipment(pack,{invoiceRevision:el('invoice').value.trim(),reportedDispatched:el('dispatched').valueAsNumber,
   ack:{invoiceRevision:el('ack-revision').value.trim(),reference:el('ack-reference').value,packingId:pack.id},
   gateIn:date('gate-in'),gateCutoff:date('gate-by'),vgm:date('vgm'),vgmCutoff:date('vgm-by'),vgmAccepted:el('vgm-accepted').checked});
  const entries=[['Packed pieces',result.packed],['Physical cartons',result.cartons],['Reported dispatched',result.reportedDispatched],['Not reported dispatched',result.notReportedDispatched],['Confirmed departed pieces','Not verified'],['Balance after confirmed departure','Not verified'],['Invoice '+el('invoice').value.trim(),result.invoiceStatus],['Gate-in',result.gateIn],['VGM',result.vgm],['Customs',result.customs],['Departure',result.departure],['Release',result.release]];
  el('metrics').replaceChildren(...entries.flatMap(([key,value])=>[node('dt',key),node('dd',value)]));
  el('report-scope').textContent=el('scope').textContent;
  el('report').hidden=false;el('result-title').focus();
 }catch(error){el('notice').textContent=error.message;}
});
el('print').addEventListener('click',()=>{if(!el('report').hidden&&load())window.print();});
window.addEventListener('beforeprint',load);
window.addEventListener('storage',event=>{if([manualHandoffKey,packingTransferPointer,null].includes(event.key))load();});
window.addEventListener('pageshow',load);
