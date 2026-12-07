import {vendorReview} from './capability.mjs';
const el=id=>document.getElementById(id),pieces=n=>n.toLocaleString('en-US')+' pieces/month';
const north={practice:true,legalVendor:'Practice vendor',site:'North',category:'Knit tops'};
const declaration={...north,quantity:80000,unit:'pieces/month',effective:'2026-10-12',recorded:'2026-10-12',source:'Practice declaration',reviewedAt:'2026-10-15'};
const certificate={...north,site:'South',validFrom:'2026-10-01',validThrough:'2026-11-01',recorded:'2026-10-12',issuerChecked:true,checkedAt:'2026-10-13'};
el('vendor').addEventListener('submit',event=>{
 event.preventDefault();
 try{
  const out=vendorReview({target:{...north,site:el('site').value},asOf:el('asof').value,knownAt:el('known').value,
   declarations:[declaration,{...declaration,quantity:100000,recorded:'2026-10-16',reviewedAt:null}],certificates:[certificate]});
  for(const [key,value] of Object.entries({'report-site':el('site').value+' site · '+el('asof').value,declared:out.declared.map(pieces).join(' / ')||'Not recorded',
   reviewed:out.reviewed==null?'Not established':pieces(out.reviewed),state:out.capacity,certificate:out.certificate,approval:out.buyerApproval,booking:out.booking}))el(key).textContent=value;
  el('report').hidden=false;el('notice').textContent='';el('report-title').focus();
 }catch(error){el('report').hidden=true;el('notice').textContent=error.message;}
});
el('vendor').addEventListener('input',()=>{el('report').hidden=true;el('notice').textContent='';});
el('print').addEventListener('click',()=>{if(!el('report').hidden)window.print();});
