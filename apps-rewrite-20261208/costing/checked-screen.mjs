import {releaseLocal,releaseSession,onReleaseStorage} from "../release-store.mjs";
import {transferKey} from '../order/practice.mjs';
import {manualHandoffKey,readManualHandoff} from '../order/manual-handoff.mjs';
import {checkedCosts,savedCostings,saveCosting,openCosting} from './checked.mjs';
import {factoryQuoteRows,factoryQuoteWorkbook} from './factory-quote.mjs';
const el=id=>document.getElementById(id),node=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:String(text)});
const currency=['USD','EUR','GBP','BDT','INR','MXN'],unit=['Per piece','Per dozen'],scope=['Sewing only','Cut and sew','Cut, make and pack'];
const qKeys=['amount','currency','unit','scope','rateBasis','asOf','validThrough'];
const map={revision:'revision',date:'date',costCurrency:'currency',cost:'cost',saleable:'saleable',countRef:'count',basePrice:'base',feeRate:'fee',feeBasis:'fee-basis'};
const same=(a,b)=>['style','colour','size'].every(k=>a[k]===b[k]);
const money=(n,c,d=2)=>c+' '+n.toFixed(d);
let ptr=null,basis=null,preview=null,copy=null,dirty=false;
try{ptr=JSON.parse(releaseSession.getItem(transferKey)??'null');}catch{}
function clearQuote(){el('quote-output').replaceChildren();el('quote').hidden=true;}
function clear(){preview=copy=null;el('result').hidden=true;el('metrics').replaceChildren();clearQuote();}
function guard(){
 const po=ptr?.kind==='manual-po'?readManualHandoff(releaseLocal,ptr.sourceCheckId):null;
 if(!po&&basis){clear();el('work').hidden=true;el('notice').textContent='This costing belongs to an earlier checked PO. Open Costing from the current PO.';}
 return po;
}
const options=(control,values)=>control.append(...values.map(v=>new Option(v||'Choose basis',v)));
options(el('currency'),currency);
for(const [side,title] of [['main','Factory quote A'],['alternate','Factory quote B (comparison only)']]){
 const box=node('fieldset'),grid=node('div');grid.className='pairs';box.append(node('legend',title),grid);
 for(const [k,label,kind,values] of [['amount','Rate','text'],['currency','Currency','select',currency],['unit','Rate unit','select',unit],['scope','Work included','select',scope],['rateBasis','Bill by','select',['','Saleable pieces','Processed pieces','Ordered pieces']],['asOf','Quote date','date'],['validThrough','Valid through','date']]){
  const control=node(kind==='select'?'select':'input');control.id=side+'-'+k;
  if(values)options(control,values);else if(kind==='date')control.type='date';else control.inputMode='decimal';
  const wrap=node('p'),tag=node('label',label);tag.htmlFor=control.id;
  control.setAttribute('aria-label',title.replace(' (comparison only)','')+': '+label);wrap.append(tag,control);grid.append(wrap);
 }
 el('quote-fields').append(box);
}
function input(po){
 const quote=side=>Object.fromEntries(qKeys.map(k=>[k,el(side+'-'+k).value.trim()]));
 return {...Object.fromEntries(Object.entries(map).map(([k,id])=>[k,el(id).value.trim()])),
  variant:po.rows[Number(el('variant').value)],main:quote('main'),alternate:quote('alternate')};
}
function countField(){el('count-field').hidden=!el('saleable').value.trim();}
function fill(po,data){
 for(const [k,id] of Object.entries(map))el(id).value=data[k]??'';
 for(const side of ['main','alternate'])for(const k of qKeys)el(side+'-'+k).value=data[side][k];
 el('variant').value=String(po.rows.findIndex(row=>same(row,data.variant)));countField();
 el('quotes').open=false;el('commercial').open=false;
}
function history(po,version=null){
 const rows=savedCostings(releaseLocal,po);el('saved').replaceChildren(...rows.map(row=>new Option('Copy '+row.version+' · '+row.revision,row.version)));
 el('history').hidden=!rows.length;if(rows.length)el('saved').value=String(version??rows.at(-1).version);
}
function list(box,rows){
 el(box).replaceChildren(...rows.map(([key,value])=>{const line=node('div');line.append(node('dt',key),node('dd',value));return line;}));
}
function render(res,version=null){
 clearQuote();el('status').textContent=(version?'Saved copy '+version:'Unsaved costing')+' · '+res.revision;
 const rows=[['Checked PO pieces',res.ordered],['Saleable pieces',res.saleable??'Not recorded'],['Cost per ordered piece',money(res.perOrdered,res.costCurrency,6)],
  ['Cost per saleable piece',res.perSaleable===null?'Not enough evidence':money(res.perSaleable,res.costCurrency,6)]];
 if(res.fee)rows.push(['Private commission per piece',money(res.fee.amount,res.costCurrency)],['Private price per piece',money(res.fee.price,res.costCurrency)]);
 list('metrics',rows);
 el('comparison').textContent=res.compare.text+(res.compare.a!==null?' · A '+money(res.compare.a,res.compare.currency)+' / dozen · B '+money(res.compare.b,res.compare.currency)+' / dozen':'')+(res.mainState?' · Quote A on '+res.costDate+': '+res.mainState:'');
 el('save').hidden=!!version;el('preview').hidden=!version||!res.recipient;el('result').hidden=false;el('result-title').focus();
}
basis=guard();
if(basis){
 el('scope').textContent=[basis.orderId,basis.revision,basis.site].join(' · ');
 el('variant').append(new Option('Choose a checked variant',''),...basis.rows.map((r,i)=>new Option([r.style,r.colour,r.size].join(' / '),i)));
 el('work').hidden=false;
 try{history(basis);}catch(e){el('notice').textContent=e.message;}
}
el('calculator').addEventListener('input',()=>{clear();countField();dirty=true;el('notice').textContent='';});
el('calculator').addEventListener('submit',e=>{
 e.preventDefault();const po=guard();if(!po)return;clear();el('notice').textContent='';
 try{const data=input(po),result=checkedCosts(po,data);preview=data;render(result);}
 catch(error){el('notice').textContent=error.message;}
});
el('save').addEventListener('click',async()=>{
 if(!preview)return;const current=preview;el('save').disabled=true;
 try{
  if(!navigator.locks)throw Error('This browser cannot save costing revisions safely.');
  await navigator.locks.request('vesa-costing-'+basis.sourceCheckId,()=>{
   const po=guard();if(!po||preview!==current)return;
   const version=saveCosting(releaseLocal,po,current);copy=openCosting(releaseLocal,po,version);preview=null;dirty=false;
   history(po,version);render(copy.result,version);el('notice').textContent='Costing copy saved on this device. Nothing sent.';
  });
 }catch(error){el('notice').textContent=error.message;}
 finally{el('save').disabled=false;}
});
el('open').addEventListener('click',()=>{
 const po=guard();if(!po)return;
 if(dirty&&!window.confirm('Discard unsaved changes?'))return;
 try{clear();copy=openCosting(releaseLocal,po,Number(el('saved').value));fill(po,copy.input);dirty=false;el('notice').textContent='';render(copy.result,copy.version);}
 catch(error){el('notice').textContent=error.message;}
});
el('preview').addEventListener('click',()=>{
 const po=guard();if(!po||!copy?.result.recipient)return;
 const rows=factoryQuoteRows(po,copy.result.recipient);
 list('quote-output',rows.map(([k,v])=>[k,k==='Rate'?Number(v).toFixed(2):v]));el('quote').hidden=false;el('quote-title').focus();
});
const printable=()=>guard()&&copy?.result.recipient&&!el('quote').hidden;
el('print').addEventListener('click',()=>{if(printable())window.print();});
el('excel').addEventListener('click',()=>{
 const po=guard();if(!po||!printable())return;
 const blob=new Blob([factoryQuoteWorkbook(po,copy.result.recipient)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
 const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='VESA-practice-factory-quote.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
});
window.addEventListener('beforeprint',()=>{if(!printable())clearQuote();});
window.addEventListener('pageshow',guard);
onReleaseStorage(e=>{if([manualHandoffKey,null].includes(e.key))guard();});
