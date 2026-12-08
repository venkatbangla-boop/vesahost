import {reviewLots} from './lots.mjs';
const scopeFields=['orderId','revision','site','sourceCheckId'];
const pattern=/^[a-zA-Z0-9-]{1,80}$/;
function key(basis,active){
 if(basis?.practice!==true||active?.practice!==true||scopeFields.some(k=>!basis[k]||basis[k]!==active[k]))throw Error('Reopen the current checked PO.');
 return 'vesa.rewrite.ppm.lot-practice.v1:'+JSON.stringify(scopeFields.map(k=>basis[k]));
}
const idFor=(scope,id)=>scope+':'+id;
export function listLotCopies(storage,basis,active){
 const prefix=key(basis,active)+':', copies=[];
 for(let i=0;i<storage.length;i++){
  const itemKey=storage.key(i);
  if(!itemKey?.startsWith(prefix))continue;
  try{
   const item=JSON.parse(storage.getItem(itemKey));
   if(item?.format!==1||itemKey!==idFor(prefix.slice(0,-1),item.id)||typeof item.id!=='string'||!pattern.test(item.id)||!Number.isFinite(Date.parse(item.savedAt)))continue;
   copies.push({id:item.id,savedAt:item.savedAt});
  }catch{}
 }
 return copies.sort((a,b)=>b.savedAt.localeCompare(a.savedAt)||b.id.localeCompare(a.id));
}
export function saveLotCopy(storage,{basis,active,lots,at,id}){
 const scope=key(basis,active);
 if(typeof id!=='string'||!pattern.test(id)||storage.getItem(idFor(scope,id))!==null)throw Error('This practice copy already exists or has an invalid reference.');
 if(listLotCopies(storage,basis,active).length>=30)throw Error('This PO has reached 30 saved practice lot copies. No existing copy was replaced.');
 reviewLots({basis,active,lots,at});
 const record={format:1,id,savedAt:at,lots};
 storage.setItem(idFor(scope,id),JSON.stringify(record));return {id,savedAt:at};
}
export function openLotCopy(storage,{basis,active,at,id}){
 const scope=key(basis,active);
 const raw=typeof id==='string'&&pattern.test(id)?storage.getItem(idFor(scope,id)):null;
 if(!raw)throw Error('This copy is not available for the current checked PO.');
 const record=JSON.parse(raw);
 if(record?.format!==1||record.id!==id||!Number.isFinite(Date.parse(record.savedAt)))throw Error('This saved copy is not valid.');
 reviewLots({basis,active,lots:record.lots,at});
 return record;
}
