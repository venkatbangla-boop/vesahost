import {checkManualOrder} from './manual.mjs';
import {publishManualHandoff} from './manual-handoff.mjs';
import {transferKey} from './practice.mjs';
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

function validate(data){
 if(!/^[A-Z0-9-]{1,40}$/.test(data.input.orderId)||!/^[A-Z0-9-]{1,20}$/.test(data.input.revision))throw Error('Use capital letters, numbers or hyphens for PO reference and revision.');
 return checkManualOrder(data.input,data.lines,{id:crypto.randomUUID(),checkedAt:new Date().toISOString()});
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
 try{localStorage.setItem(draftKey,JSON.stringify(readForm()));notice.textContent='Draft saved on this device.';}
 catch{notice.textContent='This browser could not save your draft.';}
});
byId('open-draft').addEventListener('click',()=>{
 try{
  const raw=localStorage.getItem(draftKey);
  if(raw===null){notice.textContent='No saved draft on this device.';return;}
  const data=JSON.parse(raw), result=validate(data);
  invalidate();
  byId('po').value=data.input.orderId;byId('rev').value=data.input.revision;byId('site').value=data.input.site;
  variants.replaceChildren();data.lines.forEach(line=>addRow(line));
  showCheck(result);notice.textContent='Saved draft opened and checked again.';
 }catch{notice.textContent='The saved draft could not be opened. Your current entry was kept.';}
});
byId('open-plan').addEventListener('click',()=>{
 if(!canExport())return;
 try{
  const ref=publishManualHandoff(localStorage,readForm(),checked.copy);
  sessionStorage.setItem(transferKey,JSON.stringify({kind:'manual-po',sourceCheckId:ref.sourceCheckId}));
  window.location.assign('../tna/');
 }catch(error){notice.textContent=error.message;}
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
