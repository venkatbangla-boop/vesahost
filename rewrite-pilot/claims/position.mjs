function date(d){
 if(typeof d!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d)||!Number.isFinite(Date.parse(d+'T00:00:00Z'))||new Date(d+'T00:00:00Z').toISOString().slice(0,10)!==d)throw new TypeError('Enter valid claim dates.');
 return d;
}
const keys=['claim','poRevision','lot','currency'];
const same=(a,b)=>keys.every(k=>a?.[k]&&a[k]===b?.[k]);
const amount=n=>Number.isSafeInteger(n)&&n>=0&&n<=1e12;
const allowed=['Allegation','Agreement','Withdrawal','Draft credit','Reviewed receipt'];
export function claimPosition({scope,events,asOf,knownAt}){
 if(scope?.practice!==true||!same(scope,scope)||!Array.isArray(events))throw new TypeError('Open the practice claim.');
 const cutoff=date(asOf),knowledge=date(knownAt),seen=new Set();
 const ordered=events.filter(event=>{
  if(!same(scope,event.scope))return false;
  if(!event.id||seen.has(event.id)||!event.source?.trim()||!allowed.includes(event.kind)||!amount(event.amount))throw new TypeError('Review duplicate or invalid claim evidence.');
  seen.add(event.id);
  const effective=date(event.effective),known=date(event.known);
  if(known<effective)throw new TypeError('Evidence date cannot be later than the date it was known.');
  return effective<=cutoff&&known<=knowledge;
 }).sort((a,b)=>a.effective.localeCompare(b.effective)||a.known.localeCompare(b.known));
 const allegation=ordered.filter(e=>e.kind==='Allegation').at(-1);
 const agreementEvents=ordered.filter(e=>['Agreement','Withdrawal'].includes(e.kind)&&e.reviewed===true);
 const latest=agreementEvents.at(-1),previous=agreementEvents.at(-2);
 const conflict=latest&&previous&&latest.effective===previous.effective&&(latest.amount!==previous.amount||latest.kind!==previous.kind);
 const active=!conflict&&latest?.kind==='Agreement'?latest:null;
 const receipt=active?ordered.filter(e=>e.kind==='Reviewed receipt'&&e.reviewed===true&&e.agreementId===active.id&&e.effective>=active.effective).reduce((sum,e)=>sum+e.amount,0):0;
 const drafts=ordered.filter(e=>e.kind==='Draft credit').reduce((sum,e)=>sum+e.amount,0);
 if(!Number.isSafeInteger(receipt)||!Number.isSafeInteger(drafts)||active&&receipt>active.amount)throw new RangeError('Receipt totals exceed the current agreement.');
 return {currency:scope.currency,alleged:allegation?.amount??null,agreed:active?.amount??null,receipt,
  open:active?active.amount-receipt:null,drafts,
  state:conflict?'Agreement evidence conflicts':latest?.kind==='Withdrawal'?'Agreement withdrawn':active?'Practice agreement recorded':'No agreement recorded',
  release:'No credit, payment or claim closure authorised'};
}
