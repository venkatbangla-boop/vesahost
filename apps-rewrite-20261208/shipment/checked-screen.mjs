import {releaseLocal,releaseSession,onReleaseStorage} from "../release-store.mjs";
import {inspectionContext} from './inspection-context.mjs';
import {inspectionJournalKey} from '../inspection/carton-journal.mjs';
import {transferKey} from '../order/practice.mjs';
import {manualHandoffKey,readManualHandoff} from '../order/manual-handoff.mjs';
import {packingTransferPointer,readPackingTransfer} from '../packing/shipment-transfer.mjs';
import {evidenceKinds,recordEvidence} from './evidence.mjs';
import {reviewCheckedShipment} from './checked.mjs';
import {shipmentDraftVersions,saveShipmentDraft,openShipmentDraft} from './draft-copies.mjs';
const el=id=>document.getElementById(id);
const node=(tag,value='')=>Object.assign(document.createElement(tag),{textContent:String(value)});
const id=new URLSearchParams(location.search).get('packing');
let dirty=false,last=null,documentEvidence=null,displayedPackingId=null,ackHeldIds=[],savePending=false;
const docInputs={};
for(const [key,label] of Object.entries(evidenceKinds)){
 const row=node('p'),title=node('label',label+' reference'),input=node('input');
 input.id='document-'+key;input.maxLength=100;title.htmlFor=input.id;
 row.append(title,input);el('document-fields').append(row);docInputs[key]=input;
}
const holdInputs=()=>[...el('hold-cartons').querySelectorAll('input')];
const heldIds=()=>holdInputs().filter(x=>x.checked).map(x=>x.value);
const references=()=>Object.fromEntries(Object.entries(docInputs).map(([k,x])=>[k,x.value.trim()]));
function buildCartons(pack){
 if(displayedPackingId===pack.id)return;
 displayedPackingId=pack.id;
 const list=pack.cartons.map(box=>{
  const line=node('p'),txt=node('label'),input=node('input');
  input.type='checkbox';input.value=box.id;
  const pieces=pack.packed.filter(row=>row.cartonId.trim().toLowerCase()===box.id.trim().toLowerCase()).reduce((a,row)=>a+row.quantity,0);
  txt.append(input,document.createTextNode(' Hold carton '+box.id+' ('+pieces+' pieces)'));
  line.append(txt);return line;
 });
 el('hold-cartons').replaceChildren(...list);
}
function load(){
 try{
  const candidate=JSON.parse(releaseSession.getItem(transferKey)??'null');
  const current=candidate?.kind==='manual-po'?readManualHandoff(releaseLocal,candidate.sourceCheckId):null;
  const pack=readPackingTransfer(releaseLocal,{id,current});
  el('scope').textContent=[pack.scope.orderId,pack.scope.revision,pack.scope.site,pack.packedPieces+' packed pieces',pack.physicalCartons+' cartons'].join(' · ');
  buildCartons(pack);el('entry').hidden=false;el('dispatched').max=pack.packedPieces;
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
  const copies=shipmentDraftVersions(releaseLocal,pack);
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
 return {invoiceRevision:el('invoice').value.trim(),reportedDispatched:el('dispatched').valueAsNumber,heldIds:heldIds(),evidence:documentEvidence,
  ack:{invoiceRevision:el('ack-revision').value.trim(),reference:el('ack-reference').value,packingId:pack.id,heldIds:ackHeldIds},
  gateIn:date('gate-in'),gateCutoff:date('gate-by'),vgm:date('vgm'),vgmCutoff:date('vgm-by'),vgmAccepted:el('vgm-accepted').checked};
}
function render(pack,input,version=null){
 const result=reviewCheckedShipment(pack,input);
 const observations=inspectionContext(releaseLocal,pack,input.heldIds,version?input.inspectionSequence:null);
 const coverage=observations.cartonsOutsideHold===0?'No cartons outside hold':observations.cartonsObserved+' of '+observations.cartonsOutsideHold+' cartons · '+observations.piecesObserved+' pieces observed (practice)';
 const findings=observations.cartonsObserved===0?'No in-scope observation':observations.observationsWithFindings?'Findings recorded · requires review':'No findings recorded in checked pieces';
 el('report-version').textContent=version?'Saved draft '+version+' · inspection context as saved':'';
 const entries=[['Packed pieces',result.packed],['Physical cartons',result.cartons],['Pieces in held cartons',result.heldPieces],['Pieces outside held cartons',result.availableForReportedDispatch],['Reported dispatched',result.reportedDispatched],['Not reported dispatched',result.notReportedDispatched],['Confirmed departed pieces','Not verified'],['Balance after confirmed departure','Not verified'],['Invoice '+input.invoiceRevision,result.invoiceStatus],['Gate-in',result.gateIn],['VGM',result.vgm],['Loading measurements',pack.measurementState],['Inspection coverage outside holds',coverage],['Practice inspection findings',findings],...Object.entries(result.documents).map(([key,value])=>[evidenceKinds[key],value]),['Customs',result.customs],['Departure',result.departure],['Release',result.release]];
 el('metrics').replaceChildren(...entries.map(([key,value])=>{const group=node('div');group.append(node('dt',key),node('dd',value));return group;}));
 el('report-scope').textContent=el('scope').textContent;
 el('headline').textContent=result.vgm==='Late'?'VGM missed its cutoff. Departure not verified.':result.gateIn==='Late'?'Gate-in missed its cutoff. Departure not verified.':'Departure not verified.';
 last={packId:pack.id,input:{...input,inspectionSequence:observations.sequence},version};el('report').hidden=false;el('result-title').focus();
}
el('entry').addEventListener('input',event=>{
 if(event.target===el('draft-version'))return;
 if([el('ack-reference'),el('ack-revision')].includes(event.target))ackHeldIds=heldIds();
 if(Object.values(docInputs).includes(event.target))el('doc-message').textContent='Record the reference changes before reviewing.';
 dirty=true;last=null;el('report').hidden=true;el('notice').textContent='';
});
el('entry').addEventListener('submit',event=>{
 event.preventDefault();last=null;el('report').hidden=true;el('notice').textContent='';
 const pack=load();if(!pack)return;
 try{
  if(Object.entries(references()).some(([key,value])=>value!==(documentEvidence?.records?.[key]??'')))throw Error('Record the document reference changes before reviewing.');
  render(pack,inputs(pack));
 }catch(error){el('notice').textContent=error.message;}
});
el('record-docs').addEventListener('click',()=>{
 const pack=load();if(!pack||!el('invoice').reportValidity())return;
 try{
  documentEvidence=recordEvidence(pack,el('invoice').value.trim(),heldIds(),references());
  dirty=true;last=null;el('report').hidden=true;el('notice').textContent='';
  el('doc-message').textContent='References recorded for this draft. Shipment is not verified.';
 }catch(error){
  if(!Object.values(references()).some(Boolean)&&documentEvidence){
   documentEvidence=null;dirty=true;last=null;el('report').hidden=true;
   el('doc-message').textContent='References removed from the unsaved draft.';
  }else el('doc-message').textContent=error.message;
 }
});
el('save-draft').addEventListener('click',async()=>{
 if(savePending||!last)return;
 savePending=true;const pending=last;
 try{
  if(!navigator.locks)throw Error('Use a browser that can safely save versions of this draft.');
  await navigator.locks.request('vesa-shipment-'+id,()=>{
   const pack=load();if(!pack||last!==pending||!printable())return;
   const saved=saveShipmentDraft(releaseLocal,pack,pending.input,new Date().toISOString());
   dirty=false;listSaved(pack);el('draft-version').value=saved;render(pack,pending.input,saved);el('notice').textContent='Draft '+saved+' saved in this browser.';
  });
 }catch(error){el('notice').textContent=error.message;}
 finally{savePending=false;}
});
el('open-draft').addEventListener('click',()=>{
 const pack=load();if(!pack||!el('draft-version').value)return;
 if(dirty&&!window.confirm('Replace unsaved entries with this draft?'))return;
 try{
  const version=Number(el('draft-version').value),input=openShipmentDraft(releaseLocal,pack,version);
  el('invoice').value=input.invoiceRevision;
  el('dispatched').value=input.reportedDispatched;
  el('ack-revision').value=input.ack?.invoiceRevision??'';
  el('ack-reference').value=input.ack?.reference??'';
  for(const [id,key] of Object.entries(datetimeIds))el(id).value=input[key]?.slice(0,-1)??'';
  el('vgm-accepted').checked=input.vgmAccepted;
  for(const box of holdInputs())box.checked=(input.heldIds??[]).map(x=>x.trim().toLowerCase()).includes(box.value.trim().toLowerCase());
  ackHeldIds=input.ack?.heldIds??[];
  documentEvidence=input.evidence??null;
  for(const [key,field] of Object.entries(docInputs))field.value=documentEvidence?.records?.[key]??'';
  el('doc-message').textContent='';
  dirty=false;render(pack,input,version);el('notice').textContent='Draft '+version+' reopened and checked against the current packing reference.';
 }catch(error){el('notice').textContent=error.message;}
});
function printable(){
 const pack=load();if(!pack||!last||el('report').hidden)return false;
 try{
  const check=inspectionContext(releaseLocal,pack,last.input.heldIds,last.version?last.input.inspectionSequence:null);
  if(check.sequence===last.input.inspectionSequence)return true;
  throw Error('Carton observations changed. Review the shipment draft again.');
 }catch(error){last=null;el('report').hidden=true;el('notice').textContent=error.message;return false;}
}
el('print').addEventListener('click',()=>{if(printable())window.print();});
window.addEventListener('beforeprint',()=>{if(!printable())el('report').hidden=true;});
onReleaseStorage(event=>{
 if([manualHandoffKey,packingTransferPointer,null].includes(event.key))listSaved(load());
 if(event.key===inspectionJournalKey(id)&&last&&!last.version){
  last=null;el('report').hidden=true;el('notice').textContent='Carton observations changed. Review the shipment draft again.';
 }
});
window.addEventListener('pageshow',()=>listSaved(load()));
