export const cutoffTypes=Object.freeze({
 documents:'Shipment documents',
 cargo:'Cargo readiness',
 customs:'Customs clearance',
 seal:'Container seal and close',
 gateIn:'Port gate-in',
 vgm:'VGM acceptance'
});
const bounded=(text,max)=>typeof text==='string'&&text.trim()===text&&text.length>0&&text.length<=max&&!/[\u0000-\u001f]/.test(text);
function timestamp(text){
 if(typeof text!=='string'||!/^\d{4}-\d{2}-\d{2}T\d\d:\d\d(?::\d\d)?(?:Z|[+-]\d\d:\d\d)$/.test(text))throw Error('Add a date, time and time zone.');
 const day=Date.parse(text.slice(0,10)+'T00:00:00Z');
 const value=Date.parse(text);
 if(!Number.isFinite(value)||!Number.isFinite(day)||new Date(day).toISOString().slice(0,10)!==text.slice(0,10)||Number(text.slice(11,13))>23)throw Error('Enter a valid date and time.');
 return value;
}
function sameScope(a,b){
 return a?.practice===true&&b?.practice===true&&['orderId','revision','site','sourceCheckId','booking'].every(k=>bounded(a[k],80)&&a[k]===b[k]);
}
/** Evidence is synthetic and never proves a real clearance, approval or shipment. */
export function reviewCutoffs({scope,deadlines={},events=[],asOf}){
 if(!sameScope(scope,scope))throw Error('Select the checked practice PO and booking.');
 const cutoffAsOf=timestamp(asOf);
 if(!Array.isArray(events)||events.length>200)throw Error('Review the evidence list.');
 const ids=new Set(), eligible=[];
 for(const entry of events){
  if(!sameScope(scope,entry?.scope))continue;
  if(!Object.hasOwn(cutoffTypes,entry.type)||!bounded(entry.id,120)||!bounded(entry.source,160)||!['Reported','Accepted','Rejected'].includes(entry.state))throw Error('Review the status and source for each practice record.');
  if(ids.has(entry.id))throw Error('A practice evidence record was repeated.');
  ids.add(entry.id);
  const at=timestamp(entry.at),known=timestamp(entry.knownAt);
  if(known<at)throw Error('Evidence cannot be recorded before it happened.');
  if(known<=cutoffAsOf)eligible.push({entry,at,known});
 }
 const rows=Object.entries(cutoffTypes).map(([type,label])=>{
  const date=deadlines[type]??null, due=date===null?null:timestamp(date);
  const matching=eligible.filter(x=>x.entry.type===type).sort((a,b)=>b.at-a.at||b.known-a.known);
  const latest=matching[0];
  const conflict=latest&&matching.some(x=>x!==latest&&x.at===latest.at&&x.entry.state!==latest.entry.state);
  let state;
  if(conflict)state='Conflicting evidence';
  else if(latest?.entry.state==='Rejected')state='Rejected';
  else if(due===null)state='Cutoff unknown';
  else if(latest?.entry.state==='Accepted')state=latest.at<=due?'Accepted on time':'Accepted late';
  else if(latest)state=cutoffAsOf>due?'Cutoff passed · acceptance unverified':'Reported · acceptance unverified';
  else state=cutoffAsOf>due?'Cutoff passed · no evidence':'Awaiting evidence';
  return {type,label,cutoff:date,state,evidence:latest&&!conflict?{state:latest.entry.state,at:latest.entry.at,knownAt:latest.entry.knownAt,source:latest.entry.source}:null};
 });
 return {rows,readiness:rows.every(row=>row.state==='Accepted on time')?'All listed practice cutoffs met':'Review shipment cutoffs',departure:'Not verified'};
}
