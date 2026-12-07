import {reviewProductionMovement,sameMovement} from './checked.mjs';
const fields=['orderId','revision','site','sourceCheckId'];
const snapshot=po=>Object.fromEntries(fields.map(k=>[k,po[k]]));
const samePo=(p,po)=>fields.every(k=>typeof po?.[k]==='string'&&po[k]&&po[k]===p?.[k]);
export const movementJournalKey=po=>'vesa.rewrite.production.movements.v1:'+po.sourceCheckId;
const safeId=id=>typeof id==='string'&&/^[A-Za-z0-9-]{1,80}$/.test(id);
const clean=({lot,line,transferId,variant,planned,cutAvailable,cutSent,sewOpening,sewReceived,sewGood,sewRejected,sewHeld,cutShift,sewShift,sentAt,receivedAt})=>({
 lot,line,transferId,variant:{style:variant.style,colour:variant.colour,size:variant.size},planned,cutAvailable,cutSent,sewOpening,sewReceived,sewGood,sewRejected,sewHeld,cutShift,sewShift,sentAt,receivedAt
});
function currentFor(list,input){
 return list.findLast(r=>sameMovement(r.input,input));
}
function read(storage,po){
 const entries=JSON.parse(storage.getItem(movementJournalKey(po))??'[]');
 if(!Array.isArray(entries)||entries.length>200)throw Error('Saved movements do not match this checked PO.');
 const checked=[];
 for(const r of entries){
  if(!r||!safeId(r.id)||checked.some(x=>x.id===r.id)||!samePo(r.po,po)||!Number.isFinite(Date.parse(r.at))||typeof r.source!=='string'||!r.source.trim()||r.source.length>100)throw Error('Saved movements do not match this checked PO.');
  const input=clean(r.input),previous=currentFor(checked,input);
  if((r.supersedes??null)!==(previous?.id??null))throw Error('Saved movement corrections do not match the current transfer history.');
  reviewProductionMovement(po,input);
  if(Date.parse(input.receivedAt)>Date.parse(r.at))throw Error('Saved receipt is later than its recorded time.');
  checked.push({...r,input});
 }
 return checked;
}
export function recordMovement(storage,po,{id,at,source,input,supersedes=null}){
 if(!safeId(id)||!Number.isFinite(Date.parse(at))||typeof source!=='string'||!source.trim()||source.trim().length>100)throw Error('Enter a source reference for this dated movement.');
 const entries=read(storage,po),data=clean(input);reviewProductionMovement(po,data);
 if(Date.parse(data.receivedAt)>Date.parse(at))throw Error('Reported receipt cannot be recorded before it occurs.');
 const entry={id,po:snapshot(po),at,source:source.trim(),input:data,supersedes};
 const duplicate=entries.find(r=>r.id===id);
 if(duplicate){
  const same=duplicate.source===entry.source&&duplicate.supersedes===supersedes&&JSON.stringify(duplicate.input)===JSON.stringify(data);
  if(same)return movementCopy(storage,po,id);
  throw Error('That observation ID was already used for different details.');
 }
 const current=currentFor(entries,data);
 if((current?.id??null)!==supersedes)throw Error('Open the current matching transfer before making a correction.');
 if(entries.length>=200)throw Error('This practice PO has reached 200 movement observations.');
 storage.setItem(movementJournalKey(po),JSON.stringify([...entries,entry]));
 return movementCopy(storage,po,id);
}
export function movementHistory(storage,po){
 const entries=read(storage,po);
 return entries.map(r=>({id:r.id,at:r.at,lot:r.input.lot,line:r.input.line,transferId:r.input.transferId,current:currentFor(entries,r.input)?.id===r.id}));
}
export function movementCopy(storage,po,id){
 const entries=read(storage,po),r=entries.find(x=>x.id===id);
 if(!r)throw Error('Select a saved movement for the current PO.');
 return {...r,current:currentFor(entries,r.input)?.id===r.id,result:reviewProductionMovement(po,r.input)};
}
