import {releaseLocal,releaseSession,onReleaseStorage} from "../release-store.mjs";
import {transferKey} from '../order/practice.mjs';
import {manualHandoffKey,readManualHandoff} from '../order/manual-handoff.mjs';
import {currencies,services,units,charges,cutoffNames,checkedFreight,listFreight,saveFreight,openFreight,freightRows} from './checked.mjs';
import {freightWorkbook} from './checked-workbook.mjs';
const el=id=>document.getElementById(id),node=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:String(text)});
const fields=[['revision','Review revision'],['shipment','Shipment reference'],['packing','Packing revision (as declared)'],['lane','Route'],['mode','Mode',services],['equipment','Equipment'],['asOf','Review time with offset']];
const qFields=[['revision','Revision'],['currency','Currency',currencies],['rateUnit','Rate unit',units],['chargeScope','Charge scope',charges],['amount','Total amount'],['validThrough','Valid through time with offset']];
const eFields=[['poRevision','PO revision'],['quoteId','Quote',['A','B']],['revision','Quote revision'],['shipment','Shipment reference'],['packing','Packing revision'],['at','Recorded time with offset'],['source','Private carrier reference']];
const cut=[['due','Cutoff time with offset'],['actual','Actual accepted time with offset']];
let ptr=null,basis=null,pending=null,copy=null;
try{ptr=JSON.parse(releaseSession.getItem(transferKey)??'null');}catch{}
function reset(){pending=copy=null;el('result').hidden=el('report').hidden=true;el('summary').replaceChildren();}
function guard(){
 const po=ptr?.kind==='manual-po'?readManualHandoff(releaseLocal,ptr.sourceCheckId):null;
 if(!po&&basis){reset();el('work').hidden=true;el('notice').textContent='This review belongs to an earlier checked PO. Open Freight from the current PO.';}return po;
}
function add(root,defs,prefix,accessible=''){
 for(const [k,label,items] of defs){
  const p=node('p'),tag=node('label',label),ctrl=node(items?'select':'input');ctrl.id=prefix+k;tag.htmlFor=ctrl.id;
  if(accessible)ctrl.setAttribute('aria-label',accessible+label);
  if(items)ctrl.append(...items.map(v=>new Option(v)));else{ctrl.maxLength=100;if(k==='amount')ctrl.inputMode='decimal';}
  p.append(tag,ctrl);root.append(p);
 }
}
function group(root,title,defs,prefix){
 const box=node('fieldset'),grid=node('div');grid.className='pairs';box.append(node('legend',title),grid);add(grid,defs,prefix,title+': ');el(root).append(box);
}
add(el('basis'),fields,'base-');
group('quotes','Quote A',qFields,'q0-');group('quotes','Quote B',qFields,'q1-');cutoffNames.forEach((n,i)=>group('cutoffs',n,cut,'c'+i+'-'));
add(el('letter-fields'),eFields,'e-','Evidence: ');
const get=(defs,prefix)=>Object.fromEntries(defs.map(([k])=>[k,el(prefix+k).value.trim()]));
function read(){return {...get(fields,'base-'),quotes:[0,1].map(i=>get(qFields,'q'+i+'-')),
 cutoffs:cutoffNames.map((_,i)=>get(cut,'c'+i+'-')),evidence:get(eFields,'e-')};}
function fill(d){
 const set=(defs,prefix,record)=>{for(const [k] of defs)el(prefix+k).value=record?.[k]??'';};
 set(fields,'base-',d);d.quotes.forEach((q,i)=>set(qFields,'q'+i+'-',q));d.cutoffs.forEach((c,i)=>set(cut,'c'+i+'-',c));set(eFields,'e-',d.evidence);
 el('letter').open=el('windows').open=false;
}
function history(po,n=null){
 const rows=listFreight(releaseLocal,po);el('copies').replaceChildren(...rows.map(r=>new Option('Review '+r.version+' · '+r.rev,r.version)));
 if(rows.length)el('copies').value=String(n??rows.at(-1).version);el('history').hidden=!rows.length;
}
function list(id,rows){el(id).replaceChildren(...rows.map(([k,value])=>{const d=node('div');d.append(node('dt',k),node('dd',value));return d;}));}
function render(r,v=null){
 const rates=r.rows.flatMap(q=>[['Quote '+q.id,q.status+' · '+q.booking],['Quote '+q.id+' rate',q.amountCents===null?'Unknown':q.currency+' '+(q.amountCents/100).toFixed(2)]]);
 if(r.differences)for(const d of r.differences)rates.push(['Quote '+d.id+' above lowest',(d.extraCents/100).toFixed(2)]);
 list('result-rows',[...freightRows(r),...rates]);el('version').textContent=v?'Saved review '+v:'Unsaved freight review';
 el('save').hidden=!!v;el('preview').hidden=!v;el('result').hidden=false;el('result-title').focus();
}
basis=guard();
if(basis){el('scope').textContent=[basis.orderId,basis.revision,basis.site].join(' · ')+' · No carrier booking submitted';el('work').hidden=false;try{history(basis);}catch(e){el('notice').textContent=e.message;}}
el('form').addEventListener('input',()=>{reset();el('notice').textContent='';});
el('form').addEventListener('submit',e=>{e.preventDefault();const po=guard();if(!po)return;reset();el('notice').textContent='';
 try{const data=read(),r=checkedFreight(po,data);pending=data;render(r);}catch(err){el('notice').textContent=err.message;}});
el('save').addEventListener('click',async()=>{
 if(!pending)return;const current=pending;
 try{if(!navigator.locks)throw Error('This browser cannot save safely.');
  await navigator.locks.request('vesa-freight-'+basis.sourceCheckId,()=>{
   const po=guard();if(!po||pending!==current)return;
   const n=saveFreight(releaseLocal,po,current);pending=null;copy=openFreight(releaseLocal,po,n);history(po,n);render(copy.result,n);
  });
 }catch(e){el('notice').textContent=e.message;}
});
el('open').addEventListener('click',()=>{
 const po=guard();if(po){reset();el('notice').textContent='';try{const item=openFreight(releaseLocal,po,Number(el('copies').value));copy=item;fill(item.input);render(item.result,item.version);}catch(e){el('notice').textContent=e.message;}}
});
el('preview').addEventListener('click',()=>{if(guard()&&copy){list('summary',freightRows(copy.result));el('report').hidden=false;el('report-title').focus();}});
const ready=()=>guard()&&copy&&!el('report').hidden;
el('print').addEventListener('click',()=>{if(ready())window.print();});
el('excel').addEventListener('click',()=>{
 if(!ready())return;const url=URL.createObjectURL(new Blob([freightWorkbook(copy.result)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
 const a=document.createElement('a');a.href=url;a.download='VESA-practice-freight-summary.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
});
window.addEventListener('beforeprint',()=>{if(!ready())el('report').hidden=true;});
window.addEventListener('pageshow',guard);onReleaseStorage(e=>{if([manualHandoffKey,null].includes(e.key))guard();});
