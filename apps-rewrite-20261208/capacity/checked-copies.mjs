import {checkWeeklyCapacity} from './checked.mjs';
const area=['orderId','revision','site','sourceCheckId'];
export const capacityProposalsKey=po=>'vesa.rewrite.capacity.proposals.v1:'+po.sourceCheckId;
const scope=po=>Object.fromEntries(area.map(k=>[k,po[k]]));
function read(storage,po){
 const list=JSON.parse(storage.getItem(capacityProposalsKey(po))??'[]');
 if(!Array.isArray(list)||list.length>100||list.some((r,i)=>r?.version!==i+1||!Number.isFinite(Date.parse(r.at))||area.some(k=>r.po?.[k]!==po[k])))throw Error('Saved capacity proposals do not match this checked PO.');
 return list;
}
const clean=({line,start,requested,basis,rate,rateReference,commitmentsKnown,days})=>({
 line,start,requested,basis,rate,rateReference,commitmentsKnown:commitmentsKnown===true,
 days:days.map(({minutes,downtime,allocated})=>({minutes,downtime,allocated}))
});
export const capacityProposalVersions=(storage,po)=>read(storage,po).map(({version,at,input})=>({version,at,line:input.line,start:input.start}));
export function saveCapacityProposal(storage,po,input,at){
 if(!Number.isFinite(Date.parse(at)))throw Error('A proposal needs a valid save time.');
 const list=read(storage,po), permitted=clean(input),result=checkWeeklyCapacity(po,permitted);
 if(!result.proposalAllowed)throw Error('Resolve the capacity gap or missing evidence before saving a proposal.');
 if(list.length>=100)throw Error('This checked PO has reached 100 proposal versions.');
 const r={version:list.length+1,at,po:scope(po),input:permitted};
 storage.setItem(capacityProposalsKey(po),JSON.stringify([...list,r]));
 return r.version;
}
export function openCapacityProposal(storage,po,version){
 const r=read(storage,po).find(r=>r.version===version);
 if(!r)throw Error('Choose a saved proposal for this checked PO.');
 const input=clean(r.input),result=checkWeeklyCapacity(po,input);
 if(!result.proposalAllowed)throw Error('This copy is no longer a valid practice proposal.');
 return {version:r.version,at:r.at,po:scope(po),input,result};
}
