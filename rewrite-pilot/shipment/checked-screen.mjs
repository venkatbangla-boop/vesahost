import {transferKey} from '../order/practice.mjs';
import {manualHandoffKey,readManualHandoff} from '../order/manual-handoff.mjs';
import {packingTransferPointer,readPackingTransfer} from '../packing/shipment-transfer.mjs';
import {reviewCheckedShipment} from './checked.mjs';
import {shipmentDraftVersions,saveShipmentDraft,openShipmentDraft} from './draft-copies.mjs';
const el=id=>document.getElementById(id);
const node=(tag,value='')=>Object.assign(document.createElement(tag),{textContent:String(value)});
const id=new URLSearchParams(location.search).get('packing');
let dirty=false,last=null;
function load(){
 try{
  const candidate=JSON.parse(sessionStorage.getItem(transferKey)??'null');
  const current=candidate?.kind==='manual-po'?readManualHandoff(localStorage,candidate.sourceCheckId):null;
  const pack=readPackingTransfer(localStorage,{id,current});
  el('scope').textContent=[pack.scope.orderId,pack.scope.revision,pack.scope.site,pack.packedPieces+' packed pieces',pack.physicalCartons+' cartons'].join(' · ');
  el('entry').hidden=false;el('dispatched').max=pack.packedPieces;
  return pack;
 }catch{
  last=null;el('entry').hidden=true;el('report').hidden=true;
  el('scope').textContent='Open Shipment from the current Packing check.';
  if(id)el('notice').textContent='This packing list is no longer current. Reopen it from Packing.';
  return null;
 }
}
function listSaved(pack){
 if(!pack)return;
 try{
  const copies=shipmentDraftVersions(localStorage,pack);
  const select=el('draft-version'),previous=select.value;
  select.replaceChildren(...copies.map(({version,at})=>new Option('Draft '+version+' · '+at.slice(0,16).replace('T',' ')+' UTC',version)));
  if(copies.some(c=>String(c.version)===previous))select.value=previous;
  else if(copies.length)select.value=copies.at(-1).version;
  el('saved').hidden=copies.length===0;
 }catch(error){el('saved').hidden=true;el('notice').textContent=error.message;}
}
listSaved(load());
const date=id=>el(id).value?el(id).value+'Z':'';
const datetimeIds={'gate-in':'gateIn','gate-by':'gateCutoff',vgm:'vgm','vgm-by':'vgmCutoff'};
function inputs(pack){
 return {invoiceRevision:el('invoice').value.trim(),reportedDispatched:el('dispatched').valueAsNumber,
  ack:{invoiceRevision:el('ack-revision').value.trim(),reference:el('ack-reference').value,packingId:pack.id},
  gateIn:date('gate-in'),gateCutoff:date('gate-by'),vgm:date('vgm'),vgmCutoff:date('vgm-by'),vgmAccepted:el('vgm-accepted').checked};
}
function render(pack,input){
 const result=reviewCheckedShipment(pack,input);
 const entries=[['Packed pieces',result.packed],['Physical cartons',result.cartons],['Reported dispatched',result.reportedDispatched],['Not reported dispatched',result.notReportedDispatched],['Confirmed departed pieces','Not verified'],['Balance after confirmed departure','Not verified'],['Invoice '+input.invoiceRevision,result.invoiceStatus],['Gate-in',result.gateIn],['VGM',result.vgm],['Loading measurements',pack.measurementState],['Customs',result.customs],['Departure',result.departure],['Release',result.release]];
 el('metrics').replaceChildren(...entries.map(([key,value])=>{const group=node('div');group.append(node('dt',key),node('dd',value));return group;}));
 el('report-scope').textContent=el('scope').textContent;
 el('headline').textContent=result.vgm==='Late'?'VGM missed its cutoff. Departure not verified.':result.gateIn==='Late'?'Gate-in missed its cutoff. Departure not verified.':'Departure not verified.';
 last={packId:pack.id,input};el('report').hidden=false;el('result-title').focus();
}
el('entry').addEventListener('input',event=>{
 if(event.target===el('draft-version'))return;
 dirty=true;last=null;el('report').hidden=true;el('notice').textContent='';
});
el('entry').addEventListener('submit',event=>{
 event.preventDefault();last=null;el('report').hidden=true;el('notice').textContent='';
 const pack=load();if(!pack)return;
 try{render(pack,inputs(pack));}catch(error){el('notice').textContent=error.message;}
});
el('save-draft').addEventListener('click',()=>{
 const pack=load();if(!pack||last?.packId!==pack.id)return;
 try{
  const saved=saveShipmentDraft(localStorage,pack,last.input,new Date().toISOString());
  dirty=false;listSaved(pack);el('draft-version').value=saved;el('notice').textContent='Draft '+saved+' saved in this browser.';
 }catch(error){el('notice').textContent=error.message;}
});
el('open-draft').addEventListener('click',()=>{
 const pack=load();if(!pack||!el('draft-version').value)return;
 if(dirty&&!window.confirm('Replace unsaved entries with this draft?'))return;
 try{
  const version=Number(el('draft-version').value),input=openShipmentDraft(localStorage,pack,version);
  el('invoice').value=input.invoiceRevision;
  el('dispatched').value=input.reportedDispatched;
  el('ack-revision').value=input.ack?.invoiceRevision??'';
  el('ack-reference').value=input.ack?.reference??'';
  for(const [id,key] of Object.entries(datetimeIds))el(id).value=input[key]?.slice(0,-1)??'';
  el('vgm-accepted').checked=input.vgmAccepted;
  dirty=false;render(pack,input);el('notice').textContent='Draft '+version+' reopened and checked against the current packing reference.';
 }catch(error){el('notice').textContent=error.message;}
});
el('print').addEventListener('click',()=>{if(!el('report').hidden&&load())window.print();});
window.addEventListener('beforeprint',load);
window.addEventListener('storage',event=>{if([manualHandoffKey,packingTransferPointer,null].includes(event.key))listSaved(load());});
window.addEventListener('pageshow',()=>listSaved(load()));
