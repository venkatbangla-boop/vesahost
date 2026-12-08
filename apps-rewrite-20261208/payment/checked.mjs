export const paymentKey=po=>'vesa.rewrite.payment.v1:'+po.sourceCheckId;
export const currencies=['USD','EUR','GBP','BDT','INR','MXN'];
export const eventKinds=['Pre-credit advice','Final credit on evidence','Bank fee on evidence','Amount amendment on evidence'];
function text(v,label,max=90){
 if(typeof v!=='string'||!v.trim()||v.trim().length>max||/[\x00-\x1f]/.test(v))throw Error('Enter '+label+'.');return v.trim();
}
function day(v){
 if(typeof v!=='string'||!/^\d{4}-\d\d-\d\d$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v)throw Error('Enter a valid date.');
 return v;
}
function amount(v){
 if(typeof v!=='string'||!/^(0|[1-9]\d{0,7})(\.\d{1,2})?$/.test(v))throw Error('Enter an amount with up to two decimal places.');
 const [w,f='']=v.split('.');const n=Number(w)*100+Number(f.padEnd(2,'0'));
 if(!n)throw Error('Enter a positive amount.');return n;
}
function journal(storage,po){
 if(po?.practice!==true||!po.sourceCheckId)throw Error('Open LC & Payment from a current checked PO.');
 const a=JSON.parse(storage.getItem(paymentKey(po))??'[]');
 if(!Array.isArray(a)||a.length>50||a.some((r,i)=>r.version!==i+1||r.sourceCheckId!==po.sourceCheckId))throw Error('Cannot read saved reviews for this PO.');
 return a;
}
export function paymentReview(po,input){
 if(po?.practice!==true||!po.sourceCheckId)throw Error('Open LC & Payment from a current checked PO.');
 const cutoff=day(input.cutoff),revision=text(input.revision,'a review revision'),lc=text(input.lc,'a private LC reference',50),
  lcRevision=text(input.lcRevision,'the LC revision',30),invoice=text(input.invoice,'the invoice revision',50),shipment=text(input.shipment,'the shipment revision',50);
 if(!currencies.includes(input.currency))throw Error('Choose the LC currency.');
 const common={lcRevision,invoice,shipment,currency:input.currency},original=amount(input.face),lcEffective=day(input.effective),lcKnown=day(input.known);
 if(lcKnown<lcEffective)throw Error('The LC cannot be known before its effective date.');
 const stated=input.statedDue?day(input.statedDue):null;
 let computed=null;
 if(input.trigger||input.tenor){
  if(!/^(0|[1-9]\d{0,2})$/.test(input.tenor))throw Error('Enter tenor in whole calendar days, or leave both trigger and tenor blank.');
  const d=new Date(day(input.trigger)+'T00:00Z');d.setUTCDate(d.getUTCDate()+Number(input.tenor));computed=d.toISOString().slice(0,10);
 }
 const dueState=stated&&computed&&stated!==computed?'Due dates disagree':stated&&computed?'Recorded and calculated dates agree':
  stated?'Bank date recorded; independently unverified':computed?'Calculated calendar-day estimate only':'Due date not established';
 const due=stated&&computed&&stated===computed?stated:null;
 if(!Array.isArray(input.events)||input.events.length>30)throw Error('Use at most 30 evidence rows.');
 const seen=new Set(),rows=[];
 let unmatched=0;
 for(const e of input.events){
  if(!eventKinds.includes(e.kind)||!currencies.includes(e.currency))throw Error('Choose event type and currency.');
  const at=day(e.at),known=day(e.known),reference=text(e.reference,'an evidence reference',100),value=amount(e.amount);
  if(known<at)throw Error('Evidence cannot be known before the effective date.');
  if(at>cutoff||known>cutoff)continue;
  if(['lcRevision','invoice','shipment','currency'].some(k=>common[k]!==e[k])||at<lcEffective){unmatched++;continue;}
  if(seen.has(reference.toLowerCase()))throw Error('An evidence reference appears twice at this cutoff.');
  seen.add(reference.toLowerCase());rows.push({kind:e.kind,at,known,value});
 }
 const eligible=lcEffective<=cutoff&&lcKnown<=cutoff;
 const amendment=rows.filter(e=>e.kind===eventKinds[3]).sort((a,b)=>b.at.localeCompare(a.at));
 const conflict=amendment.length>1&&amendment[0].at===amendment[1].at;
 const total=k=>rows.filter(r=>r.kind===k).reduce((sum,r)=>sum+r.value,0);
 const face=eligible?(conflict?null:amendment[0]?.value??original):null;
 const credits=eligible?total(eventKinds[1]):0,fees=eligible?total(eventKinds[2]):0,preAdvice=eligible?total(eventKinds[0]):0;
 const open=face===null||credits>face?null:face-credits;
 const status=!eligible?'LC not yet known at this cutoff':conflict?'Conflicting amendments':credits>face?'Credits exceed recorded obligation':
  !due?'Review due date':open===0?'Zero balance on practice evidence':cutoff>due?'Past recorded due date in practice':'Open in practice';
 return {po:po.orderId,poRevision:po.revision,cutoff,revision,lc,lcRevision,invoice,shipment,currency:input.currency,stated,computed,dueState,
 face,credits,fees,preAdvice,open,unmatched,status,execution:'No payment or bank instruction issued'};
}
export const listPayment=(storage,po)=>journal(storage,po).map(({version,input})=>({version,revision:input.revision}));
export function savePayment(storage,po,input){
 const result=paymentReview(po,input),rows=journal(storage,po);
 if(rows.length>=50)throw Error('This PO already has 50 reviews.');
 if(rows.some(x=>x.input.revision.trim().toLowerCase()===result.revision.toLowerCase()))throw Error('Use a new review revision. The saved copy stays unchanged.');
 const version=rows.length+1;storage.setItem(paymentKey(po),JSON.stringify([...rows,{version,sourceCheckId:po.sourceCheckId,input}]));return version;
}
export function openPayment(storage,po,n){
 const x=journal(storage,po).find(r=>r.version===n);if(!x)throw Error('Open a saved payment review.');
 return {...x,result:paymentReview(po,x.input)};
}
const money=(n,c)=>n===null?'Under review':c+' '+(n/100).toFixed(2);
export function paymentRows(r,privateView=false){
 const general=[['Purchase Order',r.po],['PO revision',r.poRevision],['Review revision',r.revision],['As of',r.cutoff],['Status',r.status],['Due date review',r.dueState],
 ['Mismatched evidence entries',r.unmatched],['Bank action',r.execution]];
 return privateView?[['Private LC reference',r.lc],...general,['Original currency',r.currency],['Face amount at cutoff',money(r.face,r.currency)],['Final credits on practice evidence',money(r.credits,r.currency)],
 ['Pre-credit advice (not applied)',money(r.preAdvice,r.currency)],['Fees (separate)',money(r.fees,r.currency)],['Open balance',money(r.open,r.currency)],
 ['Bank-stated due date',r.stated??'Not recorded'],['Calculated calendar date',r.computed??'Not calculated']]:general;
}
