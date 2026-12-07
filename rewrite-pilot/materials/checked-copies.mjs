import {checkMaterialLots} from './checked.mjs';
const fields=['orderId','revision','site','sourceCheckId'];
const scope=po=>Object.fromEntries(fields.map(k=>[k,po[k]]));
const key=po=>'vesa.rewrite.materials.checks.v1:'+po.sourceCheckId;
const project=(o,keys)=>Object.fromEntries(keys.map(k=>[k,o[k]]));
const details=['name','bom','unit','asOf','required','basis','basisReference'];
const lotFields=['id','bom','unit','booked','received','released','allocated','issued','qa','qaReference','expiry','otherOrder'];
const clean=input=>({...project(input,details),variant:project(input.variant,['style','colour','size']),lots:input.lots.map(l=>project(l,lotFields))});
function read(storage,po){
 const list=JSON.parse(storage.getItem(key(po))??'[]');
 if(!Array.isArray(list)||list.length>80||list.some((r,i)=>r?.version!==i+1||!Number.isFinite(Date.parse(r.at))||fields.some(k=>r.scope?.[k]!==po[k])))throw Error('Saved material checks do not match this checked PO.');
 return list;
}
export const materialCopies=(storage,po)=>read(storage,po).map(({version,at,input})=>({version,at,name:input.name,bom:input.bom}));
export function saveMaterialCheck(storage,po,input,at){
 if(!Number.isFinite(Date.parse(at)))throw Error('Enter a valid save time.');
 const list=read(storage,po),data=clean(input);
 checkMaterialLots(po,data);
 if(list.length>=80)throw Error('This PO has reached 80 saved material checks.');
 const entry={version:list.length+1,at,scope:scope(po),input:data};
 storage.setItem(key(po),JSON.stringify([...list,entry]));
 return entry.version;
}
export function openMaterialCheck(storage,po,version){
 const entry=read(storage,po).find(x=>x.version===version);
 if(!entry)throw Error('Select a saved check for this PO.');
 const input=clean(entry.input);
 return {version,at:entry.at,input,result:checkMaterialLots(po,input)};
}
