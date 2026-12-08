import {releaseLocal,releaseSession,onReleaseStorage} from "../release-store.mjs";
import {transferKey} from '../order/practice.mjs';
import {manualHandoffKey,readManualHandoff} from '../order/manual-handoff.mjs';
import {currencies,eventKinds,paymentReview,savePayment,openPayment,listPayment,paymentRows} from './checked.mjs';
import {paymentWorkbook} from './checked-workbook.mjs';
const el=id=>document.getElementById(id),node=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:String(text)});
const fields=[['revision','Review revision'],['cutoff','As of','date'],['lc','Private LC reference'],['lcRevision','LC revision'],['invoice','Invoice revision'],
 ['shipment','Shipment revision'],['currency','LC currency',currencies],['face','Original face amount','decimal'],['effective','LC effective date','date'],['known','LC known date','date']];
const dates=[['statedDue','Bank-stated due date','date'],['trigger','Trigger date','date'],['tenor','Tenor in calendar days','numeric']];
const eventFields=[['kind','Type',eventKinds],['lcRevision','LC revision'],['invoice','Invoice revision'],['shipment','Shipment revision'],['currency','Currency',currencies],
 ['amount','Amount','decimal'],['at','Effective date','date'],['known','Known date','date'],['reference','Private evidence reference']];
let ptr=null,basis=null,pending=null,copy=null,serial=0;const entries=[];
try{ptr=JSON.parse(releaseSession.getItem(transferKey)??'null');}catch{}
function reset(){pending=copy=null;el('result').hidden=el('report').hidden=true;el('summary').replaceChildren();}
function guard(){
 const po=ptr?.kind==='manual-po'?readManualHandoff(releaseLocal,ptr.sourceCheckId):null;
 if(!po&&basis){reset();el('work').hidden=true;el('notice').textContent='This payment review belongs to an earlier checked PO. Reopen from the current PO.';}
 return po;
}
function controls(root,defs,prefix,values={},label=''){
 const o={};for(const [k,name,kind] of defs){
  const p=node('p'),tag=node('label',name),ctrl=node(Array.isArray(kind)?'select':'input');ctrl.id=prefix+k;tag.htmlFor=ctrl.id;
  if(label)ctrl.setAttribute('aria-label',label+name);
  if(Array.isArray(kind))ctrl.append(...kind.map(x=>new Option(x)));else if(kind==='date')ctrl.type='date';else{ctrl.maxLength=100;if(kind)ctrl.inputMode=kind;}
  if(values[k]!=null)ctrl.value=values[k];p.append(tag,ctrl);root.append(p);o[k]=ctrl;
 }return o;
}
const base=controls(el('base'),fields,'base-'),due=controls(el('dates'),dates,'due-');
function input(o){return Object.fromEntries(Object.entries(o).map(([k,c])=>[k,c.value.trim()]));}
function rename(){entries.forEach((r,i)=>{r.title.textContent='Evidence '+(i+1);for(const [k,n] of eventFields)r.controls[k].setAttribute('aria-label','Evidence '+(i+1)+': '+n);});el('add').disabled=entries.length>=30;}
function add(values={}){
 if(entries.length>=30)return;
 const box=node('fieldset'),title=node('legend'),grid=node('div'),remove=node('button','Remove evidence');
 grid.className='pairs';remove.type='button';const controlsFor=controls(grid,eventFields,'e-'+ ++serial+'-',values);
 const row={box,title,controls:controlsFor};entries.push(row);box.append(title,grid,remove);el('rows').append(box);
 remove.addEventListener('click',()=>{entries.splice(entries.indexOf(row),1);box.remove();rename();reset();el('add').focus();});
 rename();return controlsFor.kind;
}
function place(data){
 for(const group of [base,due])for(const [k,c] of Object.entries(group))c.value=data[k]??'';
 entries.splice(0);el('rows').replaceChildren();data.events.forEach(add);rename();el('terms').open=el('events').open=false;
}
function refresh(po,n=null){
 const rows=listPayment(releaseLocal,po);el('copies').replaceChildren(...rows.map(r=>new Option('Review '+r.version+' · '+r.revision,r.version)));
 if(rows.length)el('copies').value=String(n??rows.at(-1).version);el('history').hidden=!rows.length;
}
function list(id,rows){el(id).replaceChildren(...rows.map(([k,value])=>{const d=node('div');d.append(node('dt',k),node('dd',value));return d;}));}
function render(r,version=null){
 list('values',paymentRows(r,true));el('version').textContent=version?'Saved review '+version:'Unsaved payment review';
 el('save').hidden=!!version;el('preview').hidden=!version;el('result').hidden=false;el('result-title').focus();
}
basis=guard();
if(basis){el('scope').textContent=[basis.orderId,basis.revision,basis.site].join(' · ')+' · Practice only';el('work').hidden=false;try{refresh(basis);}catch(e){el('notice').textContent=e.message;}}
el('add').addEventListener('click',()=>{if(guard()){const {lcRevision,invoice,shipment,currency}=input(base);reset();add({lcRevision,invoice,shipment,currency})?.focus();}});
el('form').addEventListener('input',()=>{reset();el('notice').textContent='';});
el('form').addEventListener('submit',e=>{e.preventDefault();const po=guard();if(!po)return;reset();el('notice').textContent='';
 try{const data={...input(base),...input(due),events:entries.map(r=>input(r.controls))},r=paymentReview(po,data);pending=data;render(r);}catch(err){el('notice').textContent=err.message;}});
el('save').addEventListener('click',async()=>{
 if(!pending)return;const current=pending;
 try{if(!navigator.locks)throw Error('This browser cannot save safely.');await navigator.locks.request('vesa-payment-'+basis.sourceCheckId,()=>{
  const po=guard();if(!po||pending!==current)return;const n=savePayment(releaseLocal,po,current);pending=null;copy=openPayment(releaseLocal,po,n);refresh(po,n);render(copy.result,n);
 });}catch(e){el('notice').textContent=e.message;}
});
el('open').addEventListener('click',()=>{
 const po=guard();if(po){reset();el('notice').textContent='';try{copy=openPayment(releaseLocal,po,Number(el('copies').value));place(copy.input);render(copy.result,copy.version);}catch(e){el('notice').textContent=e.message;}}
});
el('preview').addEventListener('click',()=>{if(guard()&&copy){list('summary',paymentRows(copy.result));el('report').hidden=false;el('report-title').focus();}});
const ready=()=>guard()&&copy&&!el('report').hidden;
el('print').addEventListener('click',()=>{if(ready())window.print();});
el('excel').addEventListener('click',()=>{
 if(!ready())return;const url=URL.createObjectURL(new Blob([paymentWorkbook(copy.result)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
 const a=document.createElement('a');a.href=url;a.download='VESA-practice-payment-summary.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
});
window.addEventListener('beforeprint',()=>{if(!ready())el('report').hidden=true;});
window.addEventListener('pageshow',guard);onReleaseStorage(e=>{if([manualHandoffKey,null].includes(e.key))guard();});
