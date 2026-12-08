import {releaseLocal,releaseSession,onReleaseStorage} from "../release-store.mjs";
import {checkManualOrder} from './manual.mjs';
import {publishManualHandoff} from './manual-handoff.mjs';
import {transferKey} from './practice.mjs';
import {recordAcknowledgment,assessAcknowledgment} from './acknowledgment.mjs';
import {factoryWorkbook,quantityTable} from './factory-xlsx.mjs';

const byId=id=>document.getElementById(id);
const form=byId('manual-order'), variants=byId('variants'), notice=byId('manual-notice');
const draftKey='vesa-clean-manual-po-draft-v1';
const fields=['style','colour','size','original','entered'];
const numberFields=new Set(['original','entered']);
let checked=null;

function invalidate(){
 checked=null;
 byId('review').hidden=true;
 byId('ack-panel').hidden=true;
 byId('report').hidden=true;
 notice.textContent='';
}

function setRowNames(){
 const rows=[...variants.children];
 rows.forEach((row,index)=>{
  row.querySelector('legend').textContent='Size row '+(index+1);
  const button=row.querySelector('[data-remove]');
  button.disabled=rows.length===1;
  button.setAttribute('aria-label','Remove size row '+(index+1));
 });
 byId('add-row').disabled=rows.length>=60;
}

function addRow(values={},focus=false){
 const row=byId('row-template').content.firstElementChild.cloneNode(true);
 for(const field of fields)row.querySelector('[data-field="'+field+'"]').value=values[field]??'';
 row.querySelector('[data-remove]').addEventListener('click',()=>{
  if(variants.children.length<=1)return;
  const focusTarget=row.nextElementSibling??row.previousElementSibling;
  row.remove();setRowNames();invalidate();
  focusTarget?.querySelector('[data-field="style"]').focus();
 });
 variants.append(row);
 setRowNames();
 if(focus)row.querySelector('input').focus();
}

function readForm(){
 return {input:{orderId:byId('po').value,revision:byId('rev').value,site:byId('site').value},
 lines:[...variants.children].map(row=>Object.fromEntries(fields.map(field=>{
  const control=row.querySelector('[data-field="'+field+'"]');
  return [field,numberFields.has(field)?control.valueAsNumber:control.value];
 })))};
}

function validate(data,time){
 if(!/^[A-Z0-9-]{1,40}$/.test(data.input.orderId)||!/^[A-Z0-9-]{1,20}$/.test(data.input.revision))throw Error('Use capital letters, numbers or hyphens for PO reference and revision.');
 return checkManualOrder(data.input,data.lines,time??{id:crypto.randomUUID(),checkedAt:new Date().toISOString()});
}

function showCheck(result,focus=true){
 checked=result;
 const add=rows=>rows.reduce((sum,row)=>sum+row.quantity,0).toLocaleString('en');
 byId('totals').textContent='Buyer PO: '+add(result.copy.original)+' pieces · Factory: '+add(result.copy.draft)+' pieces';
 const summary=byId('summary'), differences=byId('row-differences'), match=result.review.status==='Quantities match';
 summary.textContent=result.review.status;
 summary.classList.toggle('good',match);
 differences.replaceChildren(...result.review.differences.map(row=>{
  const li=document.createElement('li');
  li.textContent=[row.style,row.colour,row.size].join(' · ')+': '+(row.difference>0?'+':'')+row.difference+' pieces (buyer '+row.planned+', factory '+row.actual+')';
  return li;
 }));
 byId('factory-preview').hidden=!match;
 byId('open-plan').hidden=!match;
 byId('open-claims').hidden=byId('open-payment').hidden=byId('open-freight').hidden=byId('open-artwork').hidden=byId('open-cost').hidden=byId('open-packing').hidden=byId('open-capacity').hidden=byId('open-production').hidden=byId('open-materials').hidden=byId('open-sampling').hidden=byId('open-tech').hidden=!match;
 byId('ack-panel').hidden=!match;
 if(match)showAcknowledgment(result.copy);
 byId('review').hidden=false;
 if(focus)byId('review-heading').focus();
}

form.addEventListener('input',invalidate);
byId('add-row').addEventListener('click',()=>{invalidate();addRow({},true);});
form.addEventListener('submit',event=>{
 event.preventDefault();invalidate();
 try{showCheck(validate(readForm()));}catch(error){notice.textContent=error.message;}
});
byId('save-draft').addEventListener('click',()=>{
 if(!checked)return;
 try{releaseLocal.setItem(draftKey,JSON.stringify({...readForm(),checkpoint:{id:checked.copy.id,checkedAt:checked.copy.checkedAt}}));notice.textContent='Draft saved on this device.';}
 catch{notice.textContent='This browser could not save your draft.';}
});
byId('open-draft').addEventListener('click',()=>{
 try{
  const raw=releaseLocal.getItem(draftKey);
  if(raw===null){notice.textContent='No saved draft on this device.';return;}
  const data=JSON.parse(raw), result=validate(data,data.checkpoint);
  invalidate();
  byId('po').value=data.input.orderId;byId('rev').value=data.input.revision;byId('site').value=data.input.site;
  variants.replaceChildren();data.lines.forEach(line=>addRow(line));
  showCheck(result);notice.textContent='Saved draft opened and checked again.';
 }catch{notice.textContent='The saved draft could not be opened. Your current entry was kept.';}
});
function openCheckedRoute(route){
 if(!canExport())return;
 try{
  const ref=publishManualHandoff(releaseLocal,readForm(),checked.copy);
  releaseSession.setItem(transferKey,JSON.stringify({kind:'manual-po',sourceCheckId:ref.sourceCheckId}));
  window.location.assign(route);
 }catch(error){notice.textContent=error.message;}
}
byId('open-plan').addEventListener('click',()=>openCheckedRoute('../tna/'));
byId('open-cost').addEventListener('click',()=>openCheckedRoute('../costing/checked.html'));
byId('open-artwork').addEventListener('click',()=>openCheckedRoute('../artwork/checked.html'));
byId('open-freight').addEventListener('click',()=>openCheckedRoute('../freight/checked.html'));
byId('open-payment').addEventListener('click',()=>openCheckedRoute('../payment/checked.html'));
byId('open-claims').addEventListener('click',()=>openCheckedRoute('../claims/checked.html'));
byId('open-tech').addEventListener('click',()=>openCheckedRoute('../tech/checked.html'));
byId('open-sampling').addEventListener('click',()=>openCheckedRoute('../sampling/checked.html'));
byId('open-materials').addEventListener('click',()=>openCheckedRoute('../materials/checked.html'));
byId('open-production').addEventListener('click',()=>openCheckedRoute('../production/checked.html'));
byId('open-capacity').addEventListener('click',()=>openCheckedRoute('../capacity/checked.html'));
byId('open-packing').addEventListener('click',()=>openCheckedRoute('../packing/checked.html'));
const ackState=byId('ack-state'),ackResults=byId('ack-results');
const ackKey=copy=>'vesa.clean.manual-ack.v1:'+copy.id;
const ackScope=copy=>Object.fromEntries(['orderId','revision','site','practice','sourceCheckId'].map(k=>[k,k==='sourceCheckId'?copy.id:copy[k]]));
const utc=v=>v?v+'Z':'';
const reviewUtc=()=>new Date().toISOString().slice(0,19)+'Z';
function describeAcknowledgment(copy,saved){
 const result=assessAcknowledgment(copy,saved,reviewUtc());
 ackState.textContent=result.state;
 ackResults.replaceChildren(...(result.rows??[]).map(row=>{
  const li=document.createElement('li');
  li.textContent=[row.style,row.colour,row.size].join(' · ')+': '+row.covered+' of '+row.quantity+' pieces recorded';
  return li;
 }));
}
function showAcknowledgment(copy){
 try{
  const saved=JSON.parse(releaseLocal.getItem(ackKey(copy))??'null');
  for(const [id,value] of [['ack-actor',saved?.actor],['ack-source',saved?.source],['ack-at',saved?.at?.slice(0,16)],['ack-known',saved?.knownAt?.slice(0,16)]])byId(id).value=value??'';
  const lines=byId('ack-lines');
  lines.replaceChildren(...copy.draft.map((row,i)=>{
   const label=document.createElement('label'),input=document.createElement('input');
   label.textContent=[row.style,row.colour,row.size].join(' · ')+' acknowledged pieces';
   input.type='number';input.min='0';input.max=String(row.quantity);input.step='1';input.required=true;
   input.dataset.ackRow=String(i);
   input.value=String(saved?.lines?.find(x=>x.style===row.style&&x.colour===row.colour&&x.size===row.size)?.quantity??0);
   label.append(input);return label;
  }));
  describeAcknowledgment(copy,saved);
 }catch{ackResults.replaceChildren();ackState.textContent='Practice acknowledgment could not be reopened.';}
}
byId('ack-form').addEventListener('submit',event=>{
 event.preventDefault();
 if(!canExport())return;
 const {copy}=checked;
 try{
  const lines=[...byId('ack-lines').querySelectorAll('input')].map((input,i)=>({...copy.draft[i],quantity:input.valueAsNumber})).filter(row=>row.quantity!==0);
  const record=recordAcknowledgment(copy,{scope:ackScope(copy),actor:byId('ack-actor').value.trim(),source:byId('ack-source').value.trim(),at:utc(byId('ack-at').value),knownAt:utc(byId('ack-known').value),lines});
  if(Date.parse(record.knownAt)>Date.now())throw Error('Time entered cannot be in the future.');
  if(releaseLocal.getItem(ackKey(copy))!==null)throw Error('Acknowledgment already saved for this check. Check a new copy to record updated evidence.');
  releaseLocal.setItem(ackKey(copy),JSON.stringify(record));
  releaseLocal.setItem(draftKey,JSON.stringify({...readForm(),checkpoint:{id:copy.id,checkedAt:copy.checkedAt}}));
  describeAcknowledgment(copy,record);
 }catch(error){ackState.textContent=error.message;}
});
const canExport=()=>checked?.review.status==='Quantities match';
byId('factory-preview').addEventListener('click',()=>{
 if(!canExport())return;
 const {copy}=checked;
 byId('report-scope').textContent='Practice only · '+copy.orderId+' · '+copy.revision;
 byId('report-body').replaceChildren(...quantityTable(copy.draft).slice(1).map(values=>{
  const tr=document.createElement('tr');
  for(const value of values){const td=document.createElement('td');td.textContent=value;tr.append(td);}
  return tr;
 }));
 byId('report').hidden=false;
 byId('report-heading').focus();
});
byId('print').addEventListener('click',()=>{if(canExport()&&!byId('report').hidden)window.print();});
byId('download-excel').addEventListener('click',()=>{
 if(!canExport()||byId('report').hidden)return;
 const {copy}=checked, bytes=factoryWorkbook(copy.draft,{...copy,practice:true});
 const url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
 const a=document.createElement('a');a.href=url;a.download=copy.orderId+'-'+copy.revision+'-quantities.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
addRow();
byId('open-draft').disabled=false;
byId('review-order').disabled=false;
