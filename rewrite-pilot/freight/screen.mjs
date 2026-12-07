import {reviewQuotes} from './quotes.mjs';
const el=id=>document.getElementById(id);
const q={revision:'V1',lane:'Practice sea route',mode:'Sea',equipment:'40 ft',currency:'USD',rateUnit:'per container',chargeScope:'Main freight',validThrough:'2026-12-02T23:59:59Z'};
el('freight').addEventListener('submit',event=>{
 event.preventDefault();
 try{
  const basis=el('basis').value;
  const evidence=el('evidence').checked?{poRevision:'R2',shipmentId:'S1',quoteId:'A',quoteRevision:'V1',recordedAt:'2026-12-02T18:00:00Z',source:'Practice letter'}:null;
  const out=reviewQuotes({quotes:[{...q,id:'A',amountCents:100000},{...q,id:'B',currency:basis==='Different currency'?'EUR':'USD',amountCents:basis==='Charges unknown'?null:110000}],
   asOf:el('time').value,shipment:{practice:true,poRevision:el('revision').value,shipmentId:'S1'},evidence});
  el('state').textContent=out.state;
  el('quotes').replaceChildren(...out.rows.map(row=>{
   const li=document.createElement('li'),diff=out.differences?.find(item=>item.id===row.id);
   li.textContent='Quote '+row.id+' · '+(row.amountCents===null?'Charges unknown':row.currency+' '+(row.amountCents/100).toLocaleString('en-US'))+' · '+row.status+' · '+row.booking+
    (diff?.extraCents?' · '+row.currency+' '+diff.extraCents/100+' more on this basis':'');return li;
  }));
  el('execution').textContent=out.execution+'. Practice only.';
  el('report').hidden=false;el('notice').textContent='';el('report-title').focus();
 }catch(error){el('report').hidden=true;el('notice').textContent=error.message;}
});
el('freight').addEventListener('input',()=>{el('report').hidden=true;el('notice').textContent='';});
el('print').addEventListener('click',()=>{if(!el('report').hidden)window.print();});
