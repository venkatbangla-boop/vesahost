import {releaseLocal,releaseSession,onReleaseStorage} from "../release-store.mjs";
import {compareRecovery} from './progress.mjs';

function usdCents(value){
 const s=String(value??'').trim();
 if(!/^\d{1,9}(?:\.\d{1,2})?$/.test(s))throw Error('Enter each extra cost in USD. Enter 0 only when there is no extra charge.');
 const [whole,fraction='']=s.split('.');
 return Number(whole)*100+Number(fraction.padEnd(2,'0'));
}
const calendarDelta=(x,y)=>Math.round((Date.parse(x+'T00:00Z')-Date.parse(y+'T00:00Z'))/86400000);
export function compareOrderFreight({quantity,firstPieces,firstDate,restDate,waitDate,firstCost,restCost,waitCost,earliest=null}){
 if(!Number.isSafeInteger(firstPieces)||firstPieces<1||firstPieces>=quantity)throw Error('First shipment must be smaller than the checked PO, with at least one piece left.');
 if(earliest&&[firstDate,restDate,waitDate].some(date=>date<earliest))throw Error('Replacement dates must be on or after the latest review date: '+earliest+'.');
 if(firstDate>=restDate)throw Error('The remaining split shipment must be later than the first shipment.');
 const [split,wait]=compareRecovery({quantity,alternatives:[
  {id:'Split order',legs:[{quantity:firstPieces,date:firstDate,costCents:usdCents(firstCost)},{quantity:quantity-firstPieces,date:restDate,costCents:usdCents(restCost)}]},
  {id:'Ship together',legs:[{quantity,date:waitDate,costCents:usdCents(waitCost)}]}
 ]});
 return {split,wait,splitExtra:split.incrementalCents-wait.incrementalCents,firstDays:calendarDelta(wait.firstDate,split.firstDate),finalDays:calendarDelta(split.finalDate,wait.finalDate)};
}

const fieldNames=['firstPieces','firstDate','restDate','waitDate','firstCost','restCost','waitCost'];
const scopeKey=plan=>JSON.stringify(['orderId','revision','site','sourceCheckId'].map(k=>plan.basis[k]));
const quantityOf=plan=>plan.basis.rows.reduce((sum,row)=>sum+row.quantity,0);
function copyKey(plan){
 if(!plan?.finish||plan?.basis?.practice!==true||['orderId','revision','site','sourceCheckId'].some(k=>!plan.basis[k]))throw Error('Open a checked practice PO first.');
 return 'vesa.rewrite.tna.freight.v1:'+scopeKey(plan);
}
export function freightCopies(storage,plan){
 const rows=JSON.parse(storage.getItem(copyKey(plan))??'[]');
 if(!Array.isArray(rows)||rows.length>20)throw Error('Saved freight comparisons could not be opened.');
 return rows;
}
export function saveFreightCopy(storage,plan,values,earliest){
 const selected=Object.fromEntries(fieldNames.map(k=>[k,values[k]]));
 compareOrderFreight({quantity:quantityOf(plan),...selected,earliest});
 const rows=freightCopies(storage,plan);
 if(rows.length===20)throw Error('This checked PO already has 20 saved comparisons. No copy was replaced.');
 const copy={scope:scopeKey(plan),at:new Date().toISOString(),forecast:plan.finish,values:selected};
 storage.setItem(copyKey(plan),JSON.stringify([...rows,copy]));return copy;
}

export function connectFreightCompare({form,output,basisLabel,getPlan,getEarliest,history,notice,report,onInvalidate}){
 const usd=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
 const p=content=>Object.assign(document.createElement('p'),{textContent:content});
 const button=(label,click)=>{const b=Object.assign(document.createElement('button'),{textContent:label,type:'button'});b.addEventListener('click',click);return b;};
 const delta=(days,positive,negative)=>days===0?'same date':Math.abs(days)+' '+(Math.abs(days)===1?'day':'days')+' '+(days>0?positive:negative);
 let activeKey='', printRows=null, dirty=false;
 function clear(){
  output.replaceChildren();printRows=null;report.hidden=true;report.replaceChildren();notice.textContent='';onInvalidate();
 }
 function list(plan){
  history.replaceChildren();
  if(!plan)return;
  try{
   const copies=freightCopies(releaseLocal,plan);
   if(!copies.length)return;
   const select=document.createElement('select'), label=document.createElement('label');
   select.id='freight-copy';label.htmlFor=select.id;label.textContent='Saved freight comparisons';
   copies.forEach((copy,i)=>select.add(new Option('Copy '+(i+1)+' · '+copy.at.slice(0,10)+' · Forecast '+copy.forecast,String(i))));
   history.append(label,select,button('Open freight comparison',()=>{
    const current=getPlan();if(!current)return;
    if(dirty&&!window.confirm('Replace the unsaved freight entries with this copy?'))return;
    try{
     const copy=freightCopies(releaseLocal,current)[Number(select.value)];
     if(copy?.scope!==scopeKey(current))throw Error('This copy belongs to another checked PO.');
     for(const k of fieldNames)form.elements.namedItem(k).value=copy.values[k]??'';
     dirty=false;
     const ok=render(current);
     if(ok)notice.textContent='Saved comparison reopened and checked against the current review.'+(copy.forecast===current.finish?'':' Forecast changed since saving.');
    }catch(error){notice.textContent=error.message;}
   }));
  }catch(error){notice.textContent=error.message;}
 }
 const reset=plan=>{
  clear();
  if(!plan){history.replaceChildren();return;}
  const b=plan.basis, quantity=quantityOf(plan), key=scopeKey(plan);
  if(activeKey!==key){form.reset();activeKey=key;dirty=false;}
  basisLabel.textContent=b.orderId+' · '+b.revision+' · '+quantity.toLocaleString('en-US')+' checked pieces';
  list(plan);
 };
 form.addEventListener('input',()=>{clear();dirty=true;});
 function render(plan){
  clear();
  const quantity=quantityOf(plan);
  try{
   const values=Object.fromEntries(fieldNames.map(k=>[k,form.elements.namedItem(k).value]));
   values.firstPieces=Number(values.firstPieces);
   const x=compareOrderFreight({quantity,...values,earliest:getEarliest()});
   const money=value=>usd.format(value/100);
   const cost=x.splitExtra===0?'same extra cost':money(Math.abs(x.splitExtra))+(x.splitExtra>0?' more':' less');
   printRows=[
    'Split order: '+x.split.firstQuantity+' pieces on '+x.split.firstDate+'; remaining '+(quantity-x.split.firstQuantity)+' on '+x.split.finalDate+'. Extra cost '+money(x.split.incrementalCents)+'.',
    'Ship together: '+quantity+' pieces on '+x.wait.finalDate+'. Extra cost '+money(x.wait.incrementalCents)+'.',
    'Split: '+cost+'; first shipment '+delta(x.firstDays,'earlier','later')+'; last shipment '+delta(x.finalDays,'later','earlier')+'.',
    'Needs review: quantity scope, cutoffs and carrier confirmation. Neither option is booked or approved.'
   ];
   output.append(...printRows.map(p),button('Save freight comparison',()=>{
    const current=getPlan();if(!current||scopeKey(plan)!==scopeKey(current))return;
    try{saveFreightCopy(releaseLocal,current,values,getEarliest());dirty=false;list(current);notice.textContent='New freight comparison saved on this device. Plan unchanged.';}
    catch(error){notice.textContent=error.message;}
   }));return true;
  }catch(error){output.append(p(error.message));return false;}
 }
 form.addEventListener('submit',event=>{event.preventDefault();const plan=getPlan();if(plan)render(plan);});
 return {reset,fillReport(){
  report.replaceChildren();report.hidden=!printRows||!getPlan();if(report.hidden)return;
  const h=Object.assign(document.createElement('h3'),{textContent:'Practice freight comparison · estimates only'});
  report.append(h,...printRows.map(p));
 }};
}
