import {checkMaterialLots} from './checked.mjs';
const fields=['orderId','revision','site','sourceCheckId'];
const scope=po=>Object.fromEntries(fields.map(k=>[k,po[k]]));
const oldKey=po=>'vesa.rewrite.materials.checks.v1:'+po.sourceCheckId;
export const materialJournalKey='vesa.rewrite.materials.checks.v2';
const project=(o,keys)=>Object.fromEntries(keys.map(k=>[k,o[k]]));
const details=['name','bom','unit','asOf','required','basis','basisReference'];
const lotFields=['id','bom','unit','booked','received','released','allocated','issued','qa','qaReference','expiry','otherOrder','localConflict'];
const clean=input=>({...project(input,details),variant:project(input.variant,['style','colour','size']),lots:input.lots.map(l=>project(l,lotFields))});
function readAll(storage){
 const groups=JSON.parse(storage.getItem(materialJournalKey)??'[]');
 if(!Array.isArray(groups)||groups.length>200||groups.some(g=>!g?.scope||fields.some(k=>typeof g.scope[k]!=='string'||!g.scope[k])||!Array.isArray(g.list)||g.list.length>80)||
 new Set(groups.map(g=>g.scope.sourceCheckId)).size!==groups.length)throw Error('Saved material checks cannot be read.');
 return groups;
}
function read(storage,po,groups=readAll(storage)){
 const group=groups.find(g=>g.scope.sourceCheckId===po.sourceCheckId);
 if(group&&fields.some(k=>group.scope[k]!==po[k]))throw Error('Saved material checks do not match this checked PO.');
 const list=group?.list??JSON.parse(storage.getItem(oldKey(po))??'[]');
 if(!Array.isArray(list)||list.length>80||list.some((r,i)=>r?.version!==i+1||!Number.isFinite(Date.parse(r.at))||fields.some(k=>r.scope?.[k]!==po[k])))throw Error('Saved material checks do not match this checked PO.');
 return list;
}
const norm=s=>s.trim().toLowerCase();
function materialKey(po,input){
 return JSON.stringify([norm(po.site),norm(po.orderId),norm(input.name),input.variant.style,input.variant.colour,input.variant.size]);
}
const physical=(po,input,lot)=>JSON.stringify([norm(po.site),norm(input.name),norm(lot.id)]);
function currentChecks(groups){
 const byMaterial=new Map();
 for(const g of groups)for(const r of g.list){
  const k=materialKey(g.scope,r.input),old=byMaterial.get(k);
  if(!old||r.at>old.at||(r.at===old.at&&r.version>=old.version))byMaterial.set(k,r);
 }
 return byMaterial;
}
export function refreshMaterialCheck(storage,po,input,groups=readAll(storage)){
 const data=clean(input);
 checkMaterialLots(po,data);
 const same=materialKey(po,data),others=[...currentChecks(groups)].filter(([k])=>k!==same).map(([,r])=>r);
 for(const lot of data.lots){
  lot.localConflict=Number(lot.allocated)>0&&others.some(r=>r.input.lots.some(l=>
   Number(l.allocated)>0&&physical(r.scope,r.input,l)===physical(po,data,lot)));
 }
 return {data,result:checkMaterialLots(po,data)};
}
export const materialCopies=(storage,po)=>read(storage,po).map(({version,at,input})=>({version,at,name:input.name,bom:input.bom}));
export function saveMaterialCheck(storage,po,input,at){
 if(!Number.isFinite(Date.parse(at)))throw Error('Enter a valid save time.');
 const groups=readAll(storage),list=read(storage,po,groups),{data}=refreshMaterialCheck(storage,po,input,groups);
 if(list.length>=80)throw Error('This PO has reached 80 saved material checks.');
 const entry={version:list.length+1,at,scope:scope(po),input:data};
 const next=groups.filter(g=>g.scope.sourceCheckId!==po.sourceCheckId);
 if(next.length>=200)throw Error('This browser has reached 200 checked PO material histories.');
 next.push({scope:scope(po),list:[...list,entry]});
 storage.setItem(materialJournalKey,JSON.stringify(next));
 return entry.version;
}
export function openMaterialCheck(storage,po,version){
 const entry=read(storage,po).find(x=>x.version===version);
 if(!entry)throw Error('Select a saved check for this PO.');
 const input=clean(entry.input);
 return {version,at:entry.at,input,result:checkMaterialLots(po,input)};
}
export function currentMaterialCheck(storage,po,version){
 const list=read(storage,po),entry=list.find(r=>r.version===version);
 if(!entry)return null;
 const same=materialKey(po,entry.input);
 if(list.some(r=>r.version>version&&materialKey(po,r.input)===same))return null;
 const {result}=refreshMaterialCheck(storage,po,entry.input);
 return {version,at:entry.at,variant:entry.input.variant,result};
}
