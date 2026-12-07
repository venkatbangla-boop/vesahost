import {compareCapacityForecast} from './progress.mjs';
const prefix='vesa.clean.tna.recovery.v1:';
const keys=['orderId','revision','site','sourceCheckId','practice'];
const scoped=(a,b)=>a?.practice===true&&keys.every(key=>a[key]&&a[key]===b?.[key]);
const day=value=>typeof value==='string'&&/^\d{4}-\d\d-\d\d$/.test(value)&&Number.isFinite(Date.parse(value))&&new Date(value).toISOString().slice(0,10)===value;
const fingerprint=(forecast,events,rate)=>JSON.stringify([
 rate,forecast.finish,forecast.target,forecast.calendar,
 forecast.tasks.map(row=>[row.id,row.plannedStart,row.plannedEnd]),
 events.map(row=>[row.milestone,row.actual,row.known])
]);
export function saveRecovery(storage,{id,at,current,projected,events,rate,trialRate}){
 if(!/^[a-z0-9-]{1,80}$/i.test(id)||!Number.isFinite(Date.parse(at))||
  !scoped(current?.basis,projected?.basis)||![rate,trialRate].every(n=>Number.isInteger(n)&&n>0&&n<=999999))throw Error('Build matching practice plans before saving a proposal.');
 const result=compareCapacityForecast(current,projected,events);
 if(!day(result.current)||!day(result.proposal))throw Error('Both practice forecasts need dates.');
 const copy={id,at,format:1,scope:Object.fromEntries(keys.map(key=>[key,current.basis[key]])),
  from:fingerprint(current,events,rate),rate,trialRate,...result,authority:'Proposal only · Capacity not booked'};
 if(storage.getItem(prefix+id)!==null)throw Error('This recovery proposal already exists.');
 storage.setItem(prefix+id,JSON.stringify(copy));
 return copy;
}
export function readRecoveries(storage,active,current,events,rate){
 const rows=[], match=current?.finish?fingerprint(current,events,rate):null;
 for(let i=0;i<storage.length;i++){
  const key=storage.key(i);
  if(!key?.startsWith(prefix))continue;
  try{
   const copy=JSON.parse(storage.getItem(key));
   if(copy?.format!==1||key!==prefix+copy.id||!scoped(copy.scope,active)||!day(copy.current)||!day(copy.proposal)||
    !Number.isFinite(Date.parse(copy.at))||![copy.rate,copy.trialRate].every(n=>Number.isInteger(n)&&n>0&&n<=999999)||
    copy.daysGained!==(Date.parse(copy.current)-Date.parse(copy.proposal))/86400000||typeof copy.from!=='string')continue;
   rows.push({...copy,authority:'Proposal only · Capacity not booked',historical:copy.from!==match});
  }catch{/* Leave damaged records untouched. */}
 }
 return rows.sort((a,b)=>b.at.localeCompare(a.at)||b.id.localeCompare(a.id));
}
