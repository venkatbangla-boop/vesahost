const kinds=['Fit','Lab dip','Pre-production','Size set','Sealed reference'];
const events=['Request recorded','Dispatched','Received','Feedback recorded','Change requested','Sample approved in practice','Approval withdrawn'];
const fields=['style','colour','size'];
export const sampleKinds=kinds;
export const sampleEvents=events.slice(1);
const compact=(value,max=80)=>typeof value==='string'&&value.trim().length>0&&value.trim().length<=max;
const sameVariant=(a,b)=>fields.every(k=>typeof a?.[k]==='string'&&a[k]===b?.[k]);
export function sampleTime(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}Z$/.test(value))throw Error('Enter an exact UTC date and time.');
 const d=new Date(value);
 if(!Number.isFinite(+d)||d.toISOString().slice(0,16)+'Z'!==value)throw Error('Enter a valid UTC date and time.');
 return +d;
}
export function checkedSample(po,input){
 if(po?.practice!==true||!po.sourceCheckId||!po.rows?.some(row=>sameVariant(row,input.variant)))throw Error('Choose the exact style, colour and size on a current checked PO.');
 if(!compact(input.sampleId)||!compact(input.specRevision)||!kinds.includes(input.kind))throw Error('Enter a physical sample ID, specification revision and sample type.');
 return {sampleId:input.sampleId.trim(),specRevision:input.specRevision.trim(),kind:input.kind,variant:Object.fromEntries(fields.map(k=>[k,input.variant[k]]))};
}
const transitions={
 'Request recorded':['Dispatched'],
 'Dispatched':['Received'],
 'Received':['Feedback recorded','Change requested','Sample approved in practice'],
 'Feedback recorded':['Feedback recorded','Change requested','Sample approved in practice'],
 'Sample approved in practice':['Approval withdrawn'],
 'Change requested':[],
 'Approval withdrawn':[]
};
export function sampleEvent(entry,history){
 if(!events.includes(entry.state)||!compact(entry.source,100))throw Error('Enter a recognized sample event and source reference.');
 const occurred=sampleTime(entry.occurred),known=sampleTime(entry.known);
 if(known<occurred)throw Error('A record cannot be known before the event happened.');
 const previous=history.at(-1);
 if(!previous&&entry.state!=='Request recorded')throw Error('Record the sample request first.');
 if(previous){
  if(occurred<=sampleTime(previous.occurred))throw Error('This event must be after the earlier event in UTC.');
  if(known<sampleTime(previous.known))throw Error('Date known cannot be earlier than the last recorded event.');
  if(!transitions[previous.state]?.includes(entry.state))throw Error('Record dispatch and receipt first; a resubmission needs a new physical sample ID.');
 }
 return {state:entry.state,occurred:entry.occurred,known:entry.known,source:entry.source.trim()};
}
export const nextSampleEvents=last=>transitions[last]??[];
export function sampleReport(sample,history,{effective,known,limit=history.length}){
 const through=sampleTime(effective),knownThrough=sampleTime(known);
 if(!Number.isSafeInteger(limit)||limit<0||limit>history.length)throw Error('The saved sample history is not available.');
 const rows=history.slice(0,limit).filter(e=>sampleTime(e.occurred)<=through&&sampleTime(e.known)<=knownThrough)
  .map(({state,occurred,known})=>({state,occurred,known}));
 return {sample:{...sample},effective,known,rows,state:rows.at(-1)?.state??'No sample record at these cutoffs',
  buyerApproved:false,productionReleased:false};
}
