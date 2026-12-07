function day(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))throw new TypeError('Enter a valid calendar date.');
 const ts=Date.parse(value+'T00:00:00Z');
 if(!Number.isFinite(ts)||new Date(ts).toISOString().slice(0,10)!==value)throw new TypeError('Enter a valid calendar date.');
 return value;
}
const scopeKeys=['buyer','orderId','revision','sampleId','sampleRevision','sampleType'];
const matches=(a,b)=>scopeKeys.every(k=>typeof a?.[k]==='string'&&a[k]&&a[k]===b?.[k]);
const kinds=['Dispatch','Receipt','Recorded approval','Rejected','Revoked'];

export function evaluateSample({active,events,asOf,knownAt}){
 if(active?.practice!==true||!matches(active,active)||!Array.isArray(events))throw new TypeError('Open a practice sample record.');
 const cutoff=day(asOf), known=day(knownAt);
 const seen=new Set();
 const current=[];
 for(const event of events){
  if(!matches(event.scope,active))continue;
  if(!event.id||seen.has(event.id)||!kinds.includes(event.kind)||!event.source?.trim())throw new TypeError('Check the event identity and source.');
  seen.add(event.id);
  const effective=day(event.effective), recorded=day(event.recorded);
  if(recorded<effective)throw new TypeError('Reported date cannot be before the event.');
  if(effective<=cutoff&&recorded<=known)current.push(event);
 }
 current.sort((a,b)=>a.effective.localeCompare(b.effective)||a.recorded.localeCompare(b.recorded));
 const receipt=current.filter(event=>event.kind==='Receipt').at(-1);
 const dispatch=current.filter(event=>event.kind==='Dispatch').at(-1);
 if(receipt&&dispatch&&receipt.effective<dispatch.effective)throw new TypeError('Sample receipt cannot be before dispatch.');
 const decisions=current.filter(event=>!['Dispatch','Receipt'].includes(event.kind));
 const latest=decisions.at(-1);
 let outcome='Decision pending';
 let next=receipt?'Review the sample':'Record sample receipt';
 if(latest){
  if(!receipt||latest.effective<receipt.effective)throw new TypeError('Sample decision cannot come before receipt.');
  if(latest.effective===receipt.effective||decisions.at(-2)?.effective===latest.effective){
   outcome='Needs review';next='Confirm exact times for same-day evidence';
  }else if(latest.kind==='Recorded approval'){
   outcome='Approval recorded in practice';next='Keep the exact sample revision as reference';
  }else{
   outcome=latest.kind==='Revoked'?'Approval revoked':'Sample rejected';
   next='Review comments or prepare a new sample revision';
  }
 }
 return {receipt:receipt?.effective??null,dispatch:dispatch?.effective??null,outcome,next,
   decisionDate:latest?.effective??null,asOf:cutoff,knownAt:known,productionRelease:'Not authorised'};
}
