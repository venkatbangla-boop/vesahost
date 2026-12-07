import {claimPosition} from './position.mjs';
const el=id=>document.getElementById(id),usd=value=>value==null?'Not established':'USD '+(value/100).toLocaleString('en-US',{minimumFractionDigits:2,maximumFractionDigits:2});
const scope={practice:true,claim:'C1',poRevision:'R2',lot:'Lot A',currency:'USD'};
const record=(id,kind,amount,effective,props={})=>({id,scope,kind,amount,effective,known:effective,source:'Practice case file',reviewed:true,...props});
el('claim').addEventListener('submit',event=>{
 event.preventDefault();
 try{
  const choice=el('event').value;
  const events=[record('claim','Allegation',10000,'2026-10-16'),record('agreement','Agreement',8000,'2026-10-17'),
   record('later',choice==='Agreement withdrawn'?'Withdrawal':choice,choice==='Agreement withdrawn'?0:3000,'2026-10-19',{agreementId:'agreement'})];
  const out=claimPosition({scope,events,asOf:el('asof').value,knownAt:el('known').value});
  const values={cutoff:'As of '+el('asof').value+' · Practice claim C1',alleged:usd(out.alleged),agreed:usd(out.agreed),
   receipt:usd(out.receipt),draft:usd(out.drafts),open:usd(out.open),state:out.state,release:out.release+'.'};
  for(const [key,value] of Object.entries(values))el(key).textContent=value;
  el('report').hidden=false;el('notice').textContent='';el('report-title').focus();
 }catch(error){el('report').hidden=true;el('notice').textContent=error.message;}
});
el('claim').addEventListener('input',()=>{el('report').hidden=true;el('notice').textContent='';});
el('print').addEventListener('click',()=>{if(!el('report').hidden)window.print();});
