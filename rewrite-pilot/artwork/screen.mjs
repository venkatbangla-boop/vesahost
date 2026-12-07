import {reviewArtwork} from './review.mjs';
const el=id=>document.getElementById(id);
const scope={practice:true,buyer:'Practice buyer',orderId:'PRACTICE-01',poRevision:'R2',style:'Practice tee',colour:'Navy',size:'M',artworkRevision:'V2'};
const record={scope,code:'0200000000011',action:'Recorded',source:'Practice register',at:'2026-12-07T09:00:00Z'};
el('artwork').addEventListener('submit',event=>{
 event.preventDefault();
 try{
  const scan=el('scan').value,decision=el('decision').value;
  const decisions=decision==='revoked'?[record,{...record,action:'Revoked',at:'2026-12-07T09:20:00Z'}]:[{...record,scope:{...scope,artworkRevision:decision}}];
  const out=reviewArtwork({scope,code:el('code').value,assigned:[record],scans:scan?[{...record,scope:{...scope,size:scan}}]:[],decisions,asOf:'2026-12-07T10:00:00Z'});
  for(const [key,value] of Object.entries({checksum:out.checksum,assignment:out.assignment,'sample-scan':out.sampleScan,'artwork-state':out.artwork,release:out.printRelease,explanation:out.message}))el(key).textContent=value;
  el('report').hidden=false;el('notice').textContent='';el('report-title').focus();
 }catch(error){el('report').hidden=true;el('notice').textContent=error.message;}
});
el('artwork').addEventListener('input',()=>{el('report').hidden=true;el('notice').textContent='';});
el('print').addEventListener('click',()=>{if(!el('report').hidden)window.print();});
