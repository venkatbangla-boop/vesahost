import {paymentPosition} from './balance.mjs';
const el=id=>document.getElementById(id),usd=cents=>'USD '+(cents/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
el('payment').addEventListener('submit',event=>{
 event.preventDefault();
 try{
  const obligation={practice:true,lcId:'Practice LC',revision:'R2',invoice:'INV-2',currency:'USD',faceCents:500000,
   bankDue:'2026-10-10',calculatedDue:el('due').value||null};
  const option=el('events').value;
  const events=[{id:'PRACTICE-CREDIT',kind:option==='Bank advice'?'Bank advice':'Final credit',
   scope:{...obligation,currency:option==='Unmatched currency'?'EUR':'USD'},amountCents:120000,
   effective:'2026-10-15',known:'2026-10-16',reviewed:true,source:'Practice payment record'}];
  const out=paymentPosition({obligation,events,asOf:el('asof').value,knownAt:el('known').value});
  for(const [key,value] of Object.entries({cutoff:el('asof').value+' / '+el('known').value,face:usd(out.face),credit:usd(out.credited),advice:usd(out.advice),
   balance:usd(out.open),'due-state':out.dueState,evidence:out.evidenceState}))el(key).textContent=value;
  el('report').hidden=false;el('notice').textContent='';el('report-title').focus();
 }catch(error){el('report').hidden=true;el('notice').textContent=error.message;}
});
el('payment').addEventListener('input',()=>{el('report').hidden=true;el('notice').textContent='';});
el('print').addEventListener('click',()=>{if(!el('report').hidden)window.print();});
