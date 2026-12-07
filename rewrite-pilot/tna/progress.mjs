const MS=86400000;
function calendarDay(value) {
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))throw new TypeError('Enter a valid completion date.');
 const time=Date.parse(value+'T00:00:00Z');
 if(!Number.isFinite(time)||new Date(time).toISOString().slice(0,10)!==value)throw new TypeError('Enter a valid completion date.');
 return time/MS;
}
function sameScope(left,right){
 return left?.practice===true&&right?.practice===true&&['orderId','revision','site','sourceCheckId'].every(key=>typeof left[key]==='string'&&left[key]&&left[key]===right[key]);
}
export function addCompletion(plan, prior, input){
 if(!plan?.basis?.practice||!Array.isArray(prior))throw new TypeError('Open a practice plan first.');
 if(!plan.tasks.some(task=>task.id===input.milestone))throw new TypeError('Select a milestone.');
 const actual=calendarDay(input.actual), known=calendarDay(input.known);
 if(actual>known)throw new TypeError('A future date cannot be recorded as an actual.');
 const note=String(input.source??'').trim();
 if(!note||note.length>120)throw new TypeError('Enter a short source for the practice report.');
 return [...prior,{basis:{...plan.basis},milestone:input.milestone,actual:input.actual,known:input.known,source:note,kind:'Reported in practice'}];
}
export function compareActuals(plan,events,{asOf}){
 const time=calendarDay(asOf),latest=new Map();
 for(const event of events){
  if(!sameScope(event.basis,plan.basis)||calendarDay(event.known)>time||calendarDay(event.actual)>time)continue;
  if(!latest.has(event.milestone)||calendarDay(latest.get(event.milestone).known)<=calendarDay(event.known))latest.set(event.milestone,event);
 }
 return plan.tasks.map(task=>{
  const actual=latest.get(task.id)??null;
  return {...task,actual,calendarDaysLate:actual&&task.plannedEnd?Math.max(0,calendarDay(actual.actual)-calendarDay(task.plannedEnd)):null};
 });
}
export function compareRecovery({quantity, alternatives}){
 if(!Number.isSafeInteger(quantity)||quantity<1||!Array.isArray(alternatives)||alternatives.length<2)throw new TypeError('Enter the scope and two comparable options.');
 const seen=new Set();
 return alternatives.map(option=>{
  if(!option.id||seen.has(option.id)||!Array.isArray(option.legs)||!option.legs.length)throw new TypeError('Enter distinct recovery options.');
  seen.add(option.id);
  let total=0,cost=0,first=null,last=null,firstQuantity=0;
  const reasons=[];
  for(const leg of option.legs){
   const date=calendarDay(leg.date);
   if(!Number.isSafeInteger(leg.quantity)||leg.quantity<1||!Number.isSafeInteger(leg.costCents)||leg.costCents<0)throw new TypeError('Enter each quantity and incremental cost in cents.');
   total+=leg.quantity;cost+=leg.costCents;
   if(first===null||date<first){first=date;firstQuantity=leg.quantity;}else if(date===first)firstQuantity+=leg.quantity;
   last=last===null?date:Math.max(last,date);
   if(leg.scopeReviewed!==true)reasons.push('Quantity scope not reviewed');
   if(leg.cutoffsMet!==true)reasons.push('Cutoffs not confirmed');
   if(leg.carrierRecorded!==true)reasons.push('Carrier evidence not recorded');
  }
  if(total!==quantity||!Number.isSafeInteger(cost))throw new RangeError('Options must cover the same order quantity on the same cost basis.');
  const date=day=>new Date(day*MS).toISOString().slice(0,10);
  return {id:option.id,incrementalCents:cost,firstDate:date(first),firstQuantity,finalDate:date(last),
    readiness:reasons.length?'Needs review':'Ready to review in practice',reasons:[...new Set(reasons)],booked:false};
 });
}

/** An estimate in the past is not evidence that departure happened or missed its date. */
export function departureStatus(plan,events){
 const asOf=events.filter(event=>sameScope(event.basis,plan.basis)).reduce((last,event)=>{
  calendarDay(event.known);
  return last===null||event.known>last?event.known:last;
 },null);
 const actual=asOf?compareActuals(plan,events,{asOf}).find(task=>task.id==='ship')?.actual:null;
 if(actual)return {asOf,state:'Reported, not verified',date:actual.actual};
 if(!plan.finish)return {asOf,state:'Forecast unavailable',date:null};
 if(asOf&&calendarDay(plan.finish)<calendarDay(asOf))return {asOf,state:'Needs update',date:null};
 return {asOf,state:'Estimate only',date:plan.finish};
}

export function compareCapacityForecast(current,candidate,events) {
 if(departureStatus(current,events).state!=='Estimate only')throw Error('Update shipment evidence before comparing capacity.');
 const known=departureStatus(current,events).asOf;
 const sew=current.tasks.find(task=>task.id==='sew');
 const started=events.some(event=>sameScope(event.basis,current.basis)&&['sew','finish','inspect','cargo','close','ship'].includes(event.milestone));
 if(started||!sew?.plannedStart||(known&&calendarDay(sew.plannedStart)<calendarDay(known))){
  throw Error('Provide remaining sewing quantity and work completed before testing new capacity.');
 }
 if(!sameScope(current.basis,candidate.basis)||!candidate.finish)throw Error('Keep the same checked PO and a complete draft.');
 return {current:current.finish,proposal:candidate.finish,daysGained:calendarDay(current.finish)-calendarDay(candidate.finish)};
}
