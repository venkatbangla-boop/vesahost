import {sampleTime} from './checked.mjs';
import {openSample,samplesForPo} from './sample-ledger.mjs';
const same=(a,b)=>a.kind===b.kind&&['style','colour','size'].every(k=>a.variant[k]===b.variant[k]);
const known=(e,t)=>sampleTime(e.occurred)<=t&&sampleTime(e.known)<=t;
export function sampleForWorkflow(storage,po,ref,now){
 if(po?.practice!==true||ref?.sourceCheckId!==po.sourceCheckId)return {state:'Open Sampling for the current checked PO.'};
 try{
  const cutoff=sampleTime(now),record=openSample(storage,po,ref.id);
  if(!record.events.some(e=>e.id===ref.event))return {state:'Open the current sample from Sampling.'};
  const matching=samplesForPo(storage,po).filter(s=>same(s,record.sample));
  const latest=matching.findLast(s=>known(openSample(storage,po,s.id).events[0],cutoff));
  if(!latest)return {state:'No sample evidence known at this time.'};
  if(latest.id!==record.id)return {state:'A newer physical sample replaces this reference. Open it from Sampling.'};
  const current=record.events.findLast(e=>known(e,cutoff));
  if(!current)return {state:'No sample evidence known at this time.'};
  return {state:current.state,sampleId:record.sample.sampleId,specRevision:record.sample.specRevision,kind:record.sample.kind,
   variant:[record.sample.variant.style,record.sample.variant.colour,record.sample.variant.size].join(' / '),
   occurred:current.occurred,known:current.known,newerEvidence:ref.event!==current.id,applyToPlan:false,applyToMeeting:false,buyerApproved:false,productionReleased:false};
 }catch{return {state:'This sample is unavailable for the current PO.'};}
}
