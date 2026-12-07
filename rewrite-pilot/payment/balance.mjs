function validDay(d){
 if(typeof d!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(d)||!Number.isFinite(Date.parse(d+'T00:00:00Z'))||new Date(d+'T00:00:00Z').toISOString().slice(0,10)!==d)throw new TypeError('Enter a valid report or evidence date.');
 return d;
}
const cents=x=>Number.isSafeInteger(x)&&x>=0&&x<=1e12;
const scopeKeys=['lcId','revision','invoice','currency'];
const exact=(one,two)=>scopeKeys.every(k=>one?.[k]&&one[k]===two?.[k]);
export function paymentPosition({obligation,events,asOf,knownAt}){
 if(obligation?.practice!==true||!exact(obligation,obligation)||!cents(obligation.faceCents)||!Array.isArray(events))throw new TypeError('Enter a matching practice obligation.');
 const cutoff=validDay(asOf),known=validDay(knownAt),seen=new Set();
 const bank=obligation.bankDue?validDay(obligation.bankDue):null;
 const planned=obligation.calculatedDue?validDay(obligation.calculatedDue):null;
 const due=bank&&planned&&bank!==planned?null:bank??planned;
 let credited=0, advice=0, fees=0, unmatched=0, hasReview=false;
 for(const e of events){
  if(!e.id||seen.has(e.id)||!cents(e.amountCents))throw new TypeError('Check duplicate or invalid evidence amounts.');
  seen.add(e.id);
  const effective=validDay(e.effective),recorded=validDay(e.known);
  if(recorded<effective)throw new TypeError('Evidence cannot be known before its event.');
  if(effective>cutoff||recorded>known)continue;
  if(!exact(obligation,e.scope)){unmatched++;continue;}
  if(!e.source?.trim()){hasReview=true;continue;}
  if(e.kind==='Final credit'&&e.reviewed===true){credited+=e.amountCents;}
  else if(e.kind==='Bank advice'){advice+=e.amountCents;}
  else if(e.kind==='Fee'){fees+=e.amountCents;}
  else hasReview=true;
 }
 if(![credited,advice,fees].every(Number.isSafeInteger)||credited>obligation.faceCents)throw new RangeError('Credits exceed the recorded obligation or allowed amount.');
 const open=obligation.faceCents-credited;
 return {currency:obligation.currency,face:obligation.faceCents,credited,advice,fees,open,unmatched,
  dueState:!due?(bank&&planned?'Due dates disagree':'Due date not established'):(open>0&&cutoff>due?'Open past due':'No overdue balance on this date'),
  bankDue:bank,calculatedDue:planned,
  evidenceState:hasReview||unmatched?'Evidence needs review':'Practice records only',execution:'No bank or payment action'};
}
