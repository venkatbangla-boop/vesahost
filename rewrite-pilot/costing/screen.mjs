import {costing,factoryDraft} from './calculate.mjs';
const el=id=>document.getElementById(id), number=id=>el(id).valueAsNumber, cents=id=>Math.round(number(id)*100);
const unit=value=>value==null?'Unknown':'USD '+value.toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:6});
el('costing').addEventListener('submit',event=>{
 event.preventDefault();
 try{
  const result=costing({practice:true,orderCents:cents('cost'),ordered:number('ordered'),saleable:el('saleable').value===''?null:number('saleable'),
   baseCents:cents('base'),feeBasisPoints:cents('fee'),feeBasis:el('basis').value});
  el('per-ordered').textContent=unit(result.perOrdered);
  el('per-saleable').textContent=unit(result.perSaleable);
  el('price').textContent=unit(result.privateTotalCents/100);
  el('fee-result').textContent=unit(result.privateFeeCents/100);
  el('results').hidden=false;el('report').hidden=true;el('notice').textContent='';el('result-title').focus();
 }catch(error){el('results').hidden=true;el('report').hidden=true;el('notice').textContent=error.message;}
});
el('costing').addEventListener('input',()=>{el('results').hidden=true;el('report').hidden=true;el('notice').textContent='';});
el('quote').addEventListener('input',()=>{el('report').hidden=true;});
el('quote').addEventListener('submit',event=>{
 event.preventDefault();
 if(el('results').hidden)return;
 try{
  const draft=factoryDraft({practice:true,sku:'Practice tee',orderRevision:'R2',quoteCents:cents('quoted')});
  el('factory-price').textContent=unit(draft.quoteCents/100)+' per piece';
  el('report').hidden=false;el('report-title').focus();
 }catch(error){el('notice').textContent=error.message;}
});
el('print').addEventListener('click',()=>{if(!el('report').hidden)window.print();});
