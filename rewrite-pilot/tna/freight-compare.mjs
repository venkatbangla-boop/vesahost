import {compareRecovery} from './progress.mjs';

function usdCents(value){
 const s=String(value??'').trim();
 if(!/^\d{1,9}(?:\.\d{1,2})?$/.test(s))throw Error('Enter each extra cost in USD. Enter 0 only when there is no extra charge.');
 const [whole,fraction='']=s.split('.');
 return Number(whole)*100+Number(fraction.padEnd(2,'0'));
}
const calendarDelta=(x,y)=>Math.round((Date.parse(x+'T00:00Z')-Date.parse(y+'T00:00Z'))/86400000);
export function compareOrderFreight({quantity,firstPieces,firstDate,restDate,waitDate,firstCost,restCost,waitCost}){
 if(!Number.isSafeInteger(firstPieces)||firstPieces<1||firstPieces>=quantity)throw Error('First shipment must be smaller than the checked PO, with at least one piece left.');
 if(firstDate>=restDate)throw Error('The remaining split shipment must be later than the first shipment.');
 const [split,wait]=compareRecovery({quantity,alternatives:[
  {id:'Split order',legs:[{quantity:firstPieces,date:firstDate,costCents:usdCents(firstCost)},{quantity:quantity-firstPieces,date:restDate,costCents:usdCents(restCost)}]},
  {id:'Ship together',legs:[{quantity,date:waitDate,costCents:usdCents(waitCost)}]}
 ]});
 return {split,wait,splitExtra:split.incrementalCents-wait.incrementalCents,firstDays:calendarDelta(wait.firstDate,split.firstDate),finalDays:calendarDelta(split.finalDate,wait.finalDate)};
}

export function connectFreightCompare({form,output,basisLabel,getPlan}){
 const fields=['firstPieces','firstDate','restDate','waitDate','firstCost','restCost','waitCost'];
 const usd=new Intl.NumberFormat('en-US',{style:'currency',currency:'USD'});
 const p=content=>Object.assign(document.createElement('p'),{textContent:content});
 const delta=(days,positive,negative)=>days===0?'same date':Math.abs(days)+' '+(Math.abs(days)===1?'day':'days')+' '+(days>0?positive:negative);
 let activeKey='';
 const reset=plan=>{
  output.replaceChildren();
  if(!plan)return;
  const b=plan.basis, quantity=b.rows.reduce((sum,row)=>sum+row.quantity,0);
  const key=JSON.stringify([b.orderId,b.revision,b.site,b.sourceCheckId]);
  if(activeKey!==key){form.reset();activeKey=key;}
  basisLabel.textContent=b.orderId+' · '+b.revision+' · '+quantity.toLocaleString('en-US')+' checked pieces';
 };
 form.addEventListener('input',()=>output.replaceChildren());
 form.addEventListener('submit',event=>{
  event.preventDefault();output.replaceChildren();
  const plan=getPlan();if(!plan)return;
  const b=plan.basis, quantity=b.rows.reduce((sum,row)=>sum+row.quantity,0);
  try{
   const values=Object.fromEntries(fields.map(k=>[k,form.elements.namedItem(k).value]));
   const x=compareOrderFreight({quantity,...values,firstPieces:Number(values.firstPieces)});
   const money=value=>usd.format(value/100);
   const cost=x.splitExtra===0?'same extra cost':money(Math.abs(x.splitExtra))+(x.splitExtra>0?' more':' less');
   output.append(
    p('Split order: '+x.split.firstQuantity+' pieces on '+x.split.firstDate+'; remaining '+(quantity-x.split.firstQuantity)+' on '+x.split.finalDate+'. Extra cost '+money(x.split.incrementalCents)+'.'),
    p('Ship together: '+quantity+' pieces on '+x.wait.finalDate+'. Extra cost '+money(x.wait.incrementalCents)+'.'),
    p('Split: '+cost+'; first shipment '+delta(x.firstDays,'earlier','later')+'; last shipment '+delta(x.finalDays,'later','earlier')+'.'),
    p('Needs review: quantity scope, cutoffs and carrier confirmation. Neither option is booked or approved.'));
  }catch(error){output.append(p(error.message));}
 });
 return reset;
}
