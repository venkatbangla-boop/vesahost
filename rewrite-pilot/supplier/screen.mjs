import {compareSuppliers} from './compare.mjs';
const el=id=>document.getElementById(id);
const base={id:'A',spec:'Practice jersey',currency:'EUR',unit:'yard',chargeScope:'Landed',unitPrice:19000,unitCharges:0,
 minimum:100,orderQuantity:500,validThrough:'2026-12-15'};
el('supplier').addEventListener('submit',event=>{
 event.preventDefault();
 try{
  const option=el('scenario').value;
  const quotes=[base,{...base,id:'B',currency:option==='Different currency'?'USD':'EUR',
   unit:option==='Different unit'?'kg':'yard',unitPrice:20000,unitCharges:option==='Charges unknown'?null:0}];
  const out=compareSuppliers({practice:true,quotes,asOf:el('asof').value});
  el('state').textContent=out.state;el('reason').textContent=out.reason;
  el('quotes').replaceChildren(...out.rows.map(row=>{
   const li=document.createElement('li');
   li.textContent='Quote '+row.id+' · '+row.currency+' '+(row.price/10000).toFixed(4)+' / '+row.unit+' · '+row.status+
    (row.relative!=null&&row.relative>0?' · '+row.currency+' '+(row.relative/10000).toFixed(4)+' more on this basis':'');
   return li;
  }));
  el('action').textContent=out.action+'. Practice only.';
  el('report').hidden=false;el('notice').textContent='';el('report-title').focus();
 }catch(error){el('report').hidden=true;el('notice').textContent=error.message;}
});
el('supplier').addEventListener('input',()=>{el('report').hidden=true;el('notice').textContent='';});
el('print').addEventListener('click',()=>{if(!el('report').hidden)window.print();});
