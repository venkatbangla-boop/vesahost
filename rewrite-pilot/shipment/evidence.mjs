export const evidenceKinds=Object.freeze({
 inspection:'Inspection report',
 seal:'Seal record',
 customs:'Customs document',
 carrier:'Carrier notice'
});
const scopeFields=['orderId','revision','site','sourceCheckId'];
const physicalKey=id=>typeof id==='string'?id.trim().toLowerCase():'';
const cleanRef=value=>typeof value==='string'&&value.trim().length>0&&value.trim().length<=100;
export function splitScope(packing,heldIds=[]){
 if(!Array.isArray(heldIds)||new Set(heldIds).size!==heldIds.length)throw Error('Select each held carton once.');
 const cartons=new Map((packing.cartons??[]).map(c=>[physicalKey(c.id),0]));
 for(const line of packing.packed??[]){
  const key=physicalKey(line.cartonId);
  if(!cartons.has(key)||!Number.isSafeInteger(line.quantity)||line.quantity<1)throw Error('Reopen a packing list with valid physical carton contents.');
  cartons.set(key,cartons.get(key)+line.quantity);
 }
 if((packing.cartons||packing.packed)&&([...cartons.values()].some(q=>q===0)||[...cartons.values()].reduce((a,b)=>a+b,0)!==packing.packedPieces))throw Error('Carton contents no longer match the packing list.');
 const heldKeys=heldIds.map(physicalKey);
 if(new Set(heldKeys).size!==heldKeys.length)throw Error('Select each held carton once.');
 if(heldKeys.some(id=>!cartons.has(id)))throw Error('A held carton is not in the current packing list.');
 const heldPieces=heldKeys.reduce((n,id)=>n+cartons.get(id),0);
 return {heldPieces,availableForReportedDispatch:packing.packedPieces-heldPieces,heldIds:heldKeys.sort()};
}
export function evidenceScope(packing,invoiceRevision,heldIds=[]){
 const split=splitScope(packing,heldIds);
 return {packingId:packing.id,invoiceRevision,heldIds:split.heldIds,po:Object.fromEntries(scopeFields.map(k=>[k,packing.scope?.[k]??'']))};
}
const same=(a,b)=>a?.packingId===b.packingId&&a.invoiceRevision===b.invoiceRevision&&scopeFields.every(k=>a.po?.[k]===b.po[k])&&Array.isArray(a.heldIds)&&JSON.stringify(a.heldIds)===JSON.stringify(b.heldIds);
export function recordEvidence(packing,invoiceRevision,heldIds,refs){
 const scope=evidenceScope(packing,invoiceRevision,heldIds),records={};
 for(const kind of Object.keys(evidenceKinds)){
  const value=refs[kind];
  if(value==null||value==='')continue;
  if(!cleanRef(value))throw Error(evidenceKinds[kind]+' reference is too long.');
  records[kind]=value.trim();
 }
 if(Object.keys(records).length===0)throw Error('Enter at least one document reference.');
 return {scope,records};
}
export function describeEvidence(packing,invoiceRevision,heldIds,evidence){
 const scope=evidenceScope(packing,invoiceRevision,heldIds);
 return Object.fromEntries(Object.keys(evidenceKinds).map(kind=>{
  const reference=evidence?.records?.[kind];
  const state=!cleanRef(reference)?'Not recorded':same(evidence.scope,scope)?'Reference recorded · not verified':'Out of date · record again for this draft';
  return [kind,state];
 }));
}
