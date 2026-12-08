import {releaseLocal,releaseSession,onReleaseStorage} from "../release-store.mjs";
import {options,checkedComparison,saveComparison,openComparison,listComparisons,shareRows} from './checked.mjs';
import {supplierSummaryWorkbook} from './summary-workbook.mjs';
const el=id=>document.getElementById(id),node=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:String(text)});
const keys=[['spec','Specification revision'],['currency','Currency'],['unit','Unit'],['chargeScope','Charge scope'],['deliveryPoint','Named place'],
 ['orderQuantity','Quantity priced'],['minimum','Minimum quantity'],['unitPrice','Price per unit'],['charges','Extra charges per unit'],['issue','Quote date'],['validThrough','Valid through'],['source','Private source reference']];
let pending=null,copy=null,dirty=false;
for(const side of ['A','B']){
 const box=node('fieldset'),grid=node('div');grid.className='pairs';
 // Keep the quote basis visible. The lower-frequency date and evidence fields can collapse after reopening.
 const details=node('details'),advanced=node('div');advanced.className='pairs';details.open=true;details.append(node('summary','Dates and evidence'),advanced);
 for(const [k,label] of keys){
  const p=node('p'),tag=node('label',label),control=node(options[k]?'select':'input');
  control.id=side+'-'+k;tag.htmlFor=control.id;control.setAttribute('aria-label','Quote '+side+': '+label);
  if(options[k])control.append(new Option('Choose '+label.toLowerCase(),''),...options[k].map(v=>new Option(v)));
  else if(['issue','validThrough'].includes(k))control.type='date';
  else if(['orderQuantity','minimum','unitPrice','charges'].includes(k))control.inputMode=['orderQuantity','minimum'].includes(k)?'numeric':'decimal';
  else control.maxLength=k==='source'?100:90;
  p.append(tag,control);
  if(k==='charges')p.append(node('small',' Blank means unknown; enter 0 only if confirmed.'));
  (['issue','validThrough','source'].includes(k)?advanced:grid).append(p);
 }
 box.append(node('legend','Quote '+side),grid,details);el('quotes').append(box);
}
const value=id=>el(id).value.trim();
function read(){return {revision:value('revision'),asOf:value('as-of'),quotes:['A','B'].map(side=>Object.fromEntries(keys.map(([k])=>[k,value(side+'-'+k)])))};}
function fill(data){
 el('revision').value=data.revision;el('as-of').value=data.asOf;
 data.quotes.forEach((q,i)=>{for(const [k] of keys)el((i?'B':'A')+'-'+k).value=q[k];});
 for(const d of el('quotes').querySelectorAll('details'))d.open=false;
}
function list(dl,rows){
 dl.replaceChildren(...rows.map(([k,v])=>{const g=node('div');g.append(node('dt',k),node('dd',v));return g;}));
}
function history(v){
 const rows=listComparisons(releaseLocal);
 el('saved').replaceChildren(...rows.map(r=>new Option(r.version+' · '+r.revision,r.version)));
 if(rows.length)el('saved').value=String(v??rows.at(-1).version);
 el('history').hidden=!rows.length;
}
function reset(){
 pending=copy=null;el('result').hidden=el('report').hidden=true;el('summary').replaceChildren();el('notice').textContent='';
}
const rate=(n,r)=>r.currency+' '+(n/10000).toFixed(4)+' / '+r.unit;
function render(result,version=null){
 el('version').textContent=(version?'Saved copy '+version:'Unsaved comparison')+' · '+result.revision;
 el('finding').textContent=result.reason;
 el('results').replaceChildren(...result.rows.map(r=>{
  const article=node('article'),dl=node('dl');
  list(dl,[['Status',r.status],['Price',rate(r.price,r)],['Price + listed charges',r.total===null?'Unknown':rate(r.total,r)],
   ['Quantity priced',r.orderQuantity+' '+r.unit],['Minimum quantity',r.minimum+' '+r.unit],['Valid through',r.validThrough],
   ...(r.relative===null?[]:[['Difference from lowest',rate(r.relative,r)]])]);
  article.append(node('h3','Quote '+r.id),dl);return article;
 }));
 el('save').hidden=!!version;el('show-summary').hidden=!version;el('result').hidden=false;el('result-title').focus();
}
try{history();}catch(e){el('notice').textContent=e.message;}
el('form').addEventListener('input',()=>{dirty=true;reset();});
el('form').addEventListener('submit',evt=>{
 evt.preventDefault();reset();
 try{const data=read(),result=checkedComparison(data);pending=data;render(result);}
 catch(e){el('notice').textContent=e.message;}
});
el('save').addEventListener('click',async()=>{
 if(!pending)return;const current=pending;
 try{
  if(!navigator.locks)throw Error('Use a browser that can save safely.');
  await navigator.locks.request('vesa-supplier-compare',()=>{
   if(pending!==current)return;
   const v=saveComparison(releaseLocal,current);copy=openComparison(releaseLocal,v);
   pending=null;dirty=false;history(v);render(copy.result,v);
  });
 }catch(e){el('notice').textContent=e.message;}
});
el('open').addEventListener('click',()=>{
 if(dirty&&!window.confirm('Discard changes and open the saved comparison?'))return;
 try{reset();copy=openComparison(releaseLocal,Number(value('saved')));fill(copy.input);dirty=false;render(copy.result,copy.version);}
 catch(e){el('notice').textContent=e.message;}
});
el('show-summary').addEventListener('click',()=>{
 if(!copy)return;list(el('summary'),shareRows(copy.result));el('report').hidden=false;el('report-title').focus();
});
const printable=()=>copy&&!el('report').hidden;
el('print').addEventListener('click',()=>{if(printable())window.print();});
el('excel').addEventListener('click',()=>{
 if(!printable())return;
 const url=URL.createObjectURL(new Blob([supplierSummaryWorkbook(copy.result)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
 const a=document.createElement('a');a.href=url;a.download='VESA-practice-comparison-summary.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
});
window.addEventListener('beforeprint',()=>{if(!printable())el('report').hidden=true;});
