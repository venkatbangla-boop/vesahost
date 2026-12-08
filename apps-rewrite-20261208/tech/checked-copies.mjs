import {reviewTechPack} from './checked.mjs';
const fields=['orderId','revision','site','sourceCheckId'];
const keys=['style','colour','size'];
export const techPackKey=po=>'vesa.rewrite.tech.specs.v1:'+po.sourceCheckId;
const same=(a,b)=>keys.every(k=>a[k]===b[k]);
const take=(o,seq)=>Object.fromEntries(seq.map(k=>[k,o[k]]));
const clean=input=>({...take(input,['spec','date','state','reference']),variant:take(input.variant,keys),
 measurements:input.measurements.map(m=>take(m,['point','unit','target','lower','upper'])),
 materials:input.materials.map(m=>take(m,['name','quantity','unit'])),workmanship:[...input.workmanship]});
function read(storage,po){
 const rows=JSON.parse(storage.getItem(techPackKey(po))??'[]');
 if(!Array.isArray(rows)||rows.length>50||rows.some((r,i)=>r.version!==i+1||!Number.isFinite(Date.parse(r.at))||fields.some(k=>r.scope?.[k]!==po[k])))throw Error('Saved revisions do not match this checked PO.');
 return rows;
}
export function freezeTechPack(storage,po,input,at){
 if(!Number.isFinite(Date.parse(at)))throw Error('Enter a valid save time.');
 const list=read(storage,po),data=clean(input),out=reviewTechPack(po,data);
 if(list.length>=50)throw Error('This PO has reached 50 frozen specifications.');
 if(list.some(r=>same(r.input.variant,data.variant)&&r.input.spec.trim().toLowerCase()===out.spec.toLowerCase()))throw Error('Use a new specification revision. The earlier copy stays frozen.');
 const version=list.length+1;
 storage.setItem(techPackKey(po),JSON.stringify([...list,{version,scope:take(po,fields),at,input:data}]));
 return version;
}
export const techPackVersions=(storage,po)=>read(storage,po).map(r=>({version:r.version,spec:r.input.spec,variant:r.input.variant,at:r.at}));
export function openTechPack(storage,po,version){
 const r=read(storage,po).find(r=>r.version===version);
 if(!r)throw Error('Select a frozen specification for this checked PO.');
 const input=clean(r.input);
 return {version,at:r.at,input,result:reviewTechPack(po,input)};
}
