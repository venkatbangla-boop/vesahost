import {capacityProposalVersions,openCapacityProposal} from './checked-copies.mjs';
const lineKey=s=>s.trim().toLowerCase();
const scope=['orderId','revision','site','sourceCheckId'];
export function capacityForPlan(storage,current,proposal){
 if(!current||current.practice!==true||proposal?.sourceCheckId!==current.sourceCheckId)return {state:'Open the current PO and capacity proposal again.'};
 if(!Number.isSafeInteger(proposal.version)||proposal.version<1)return {state:'Open a saved capacity proposal.'};
 try{
  const copy=openCapacityProposal(storage,current,proposal.version);
  if(scope.some(k=>copy.po[k]!==current[k]))return {state:'Open the current PO and capacity proposal again.'};
  const r=copy.result;
  const newer=capacityProposalVersions(storage,current).some(v=>v.version>copy.version&&lineKey(v.line)===lineKey(r.line)&&v.start===r.start);
  if(newer)return {state:'A newer proposal exists for this line and window. Reopen it from Capacity.'};
  return {state:'Current practice proposal',version:copy.version,asOf:copy.at,site:current.site,line:r.line,start:r.start,
   windowEnd:r.days.at(-1).date,basis:r.basis,rate:r.rate,proposed:r.requested,remaining:r.available,
   booked:false,applyRate:false};
 }catch{return {state:'This capacity proposal is not available for the current PO.'};}
}
