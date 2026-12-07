import {evaluateSample} from './chronology.mjs';
const el=id=>document.getElementById(id);
const active={practice:true,buyer:'Practice buyer',orderId:'PRACTICE-01',revision:'R2',sampleId:'PP-1',sampleRevision:'V2',sampleType:'PP'};
el('sample').addEventListener('submit',event=>{
 event.preventDefault();
 try{
  const receipt=el('receipt').value,decision=el('decision-date').value;
  const events=[{scope:active,id:'receipt',kind:'Receipt',effective:receipt,recorded:receipt,source:'Practice sample receipt'}];
  if(decision)events.push({scope:{...active,sampleRevision:el('revision').value},id:'decision',kind:'Recorded approval',
   effective:decision,recorded:el('decision-known').value,source:'Practice sample review'});
  const out=evaluateSample({active,events,asOf:el('asof').value,knownAt:el('known').value});
  for(const [key,value] of Object.entries({cutoff:out.asOf+' / '+out.knownAt,received:out.receipt??'Not recorded by cutoff',
   result:out.outcome,'visible-decision':out.decisionDate??'Not recorded by cutoff',next:out.next,release:out.productionRelease}))
   el(key).textContent=value;
  el('report').hidden=false;el('notice').textContent='';el('report-title').focus();
 }catch(error){el('report').hidden=true;el('notice').textContent=error.message;}
});
el('sample').addEventListener('input',()=>{el('report').hidden=true;el('notice').textContent='';});
el('print').addEventListener('click',()=>{if(!el('report').hidden)window.print();});
