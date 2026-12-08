import {compareActuals} from './progress.mjs';

const prefix='vesa.rewrite.practice.tna.copy.v1.';
const keys=['orderId','revision','site','sourceCheckId','practice'];
const matches=(a,b)=>a?.practice===true&&keys.every(key=>a[key]&&a[key]===b?.[key]);

export function makePlanCopy({id,at,baseline,forecast,events,readings}){
 if(!/^[a-zA-Z0-9-]{1,80}$/.test(id)||!Number.isFinite(Date.parse(at))||
    !baseline?.finish||!forecast?.finish||!matches(baseline.basis,forecast.basis)||
    !Array.isArray(baseline.tasks)||!Array.isArray(forecast.tasks)||!Array.isArray(events)||
    events.some(event=>!matches(event.basis,baseline.basis)))throw new TypeError('Build a complete matching practice plan before saving.');
 return {format:1,id,at,scope:Object.fromEntries(keys.map(k=>[k,baseline.basis[k]])),baseline:structuredClone(baseline),
   forecast:structuredClone(forecast),events:structuredClone(events),
   readings:{start:readings.start,target:readings.target,rate:readings.rate}};
}

export function putPlanCopy(storage,copy){
 const key=prefix+copy.id;
 if(storage.getItem(key)!==null)throw new Error('This practice copy already exists.');
 storage.setItem(key,JSON.stringify(copy));
}
export function planCopies(storage,active){
 const list=[];
 for(let i=0;i<storage.length;i++){
  const key=storage.key(i);
  if(!key?.startsWith(prefix))continue;
  try{
   const record=JSON.parse(storage.getItem(key));
   if(record?.format===1&&key===prefix+record.id&&matches(record.scope,active))list.push(validateCopy(record,active));
  }catch{/* Ignore unreadable copies without changing them. */}
 }
 return list.sort((a,b)=>b.at.localeCompare(a.at));
}
export function validateCopy(copy,active){
 if(copy?.format!==1||!matches(copy.scope,active)||!matches(copy.baseline?.basis,active)||!matches(copy.forecast?.basis,active))throw new TypeError('This copy does not match the current PO reference.');
 return makePlanCopy(copy);
}
export function reportRows(baseline,forecast,events){
 if(!matches(baseline.basis,forecast.basis))throw new TypeError('Plan and forecast do not match.');
 const known=events.reduce((latest,event)=>event.known>latest?event.known:latest,'0001-01-01');
 const entries=new Map(forecast.tasks.map(task=>[task.id,task]));
 return compareActuals(baseline,events,{asOf:known}).map(row=>({
   milestone:row.label, plannedEnd:row.plannedEnd, forecastEnd:entries.get(row.id)?.plannedEnd??null,
   reportedEnd:row.actual?.actual??null, calendarDaysLate:row.calendarDaysLate
 }));
}
