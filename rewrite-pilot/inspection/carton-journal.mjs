import {cartonsFor,inspectCheckedCarton} from './checked.mjs';
const scopeKeys=['orderId','revision','site','sourceCheckId'];
export const inspectionJournalKey=id=>'vesa.rewrite.inspection.opened-cartons.v1:'+id;
const clean=({carton,checked,defective,defects,points,outside,packing})=>({carton,checked:[...checked],defective,
 defects:{critical:defects.critical,major:defects.major,minor:defects.minor},points,outside,packing});
function read(storage,pack){
 const history=JSON.parse(storage.getItem(inspectionJournalKey(pack.id))??'[]');
 if(!Array.isArray(history)||history.length>cartonsFor(pack).length)throw Error('Saved carton observations do not match this packing list.');
 const observed=[];
 for(const [i,record] of history.entries()){
  if(!record||record.sequence!==i+1||!Number.isFinite(Date.parse(record.at))||record.packingId!==pack.id||scopeKeys.some(k=>typeof pack.scope?.[k]!=='string'||pack.scope[k]!==record.po?.[k]))throw Error('Saved carton observations do not match this packing list.');
  const observation=inspectCheckedCarton(pack,record.data,observed.map(x=>x.observation.carton));
  observed.push({...record,observation});
 }
 return observed;
}
export function inspectionHistory(storage,pack){
 return read(storage,pack).map(({at,sequence,observation})=>({at,sequence,observation}));
}
export function saveCartonObservation(storage,pack,input,at){
 if(scopeKeys.some(k=>typeof pack.scope?.[k]!=='string')||!Number.isFinite(Date.parse(at)))throw Error('Save only against a current packing list and dated record.');
 const history=read(storage,pack);
 const data=clean(input),observation=inspectCheckedCarton(pack,data,history.map(x=>x.observation.carton));
 const record={sequence:history.length+1,at,packingId:pack.id,po:Object.fromEntries(scopeKeys.map(k=>[k,pack.scope[k]])),data};
 storage.setItem(inspectionJournalKey(pack.id),JSON.stringify([...history.map(({observation,...r})=>r),record]));
 return {...record,observation};
}
