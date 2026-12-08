import {checkCheckedPacking} from './checked.mjs';
const scope=['orderId','revision','site','sourceCheckId'];
function key(basis,current){
 if(basis?.practice!==true||current?.practice!==true||scope.some(k=>!basis[k]||basis[k]!==current[k]))throw Error('Open the current checked PO.');
 return 'vesa.rewrite.packing.checked.v1:'+JSON.stringify(scope.map(k=>basis[k]));
}
export function packingCopies(storage,basis,current){
 const rows=JSON.parse(storage.getItem(key(basis,current))??'[]');
 if(!Array.isArray(rows)||rows.length>30)throw Error('Saved packing copies could not be opened.');
 return rows;
}
function checkedData(data){
 return {
  cartons:data.cartons.map(({id,label,lengthMm,widthMm,heightMm,grossGrams})=>({id,label,lengthMm,widthMm,heightMm,grossGrams})),
  packed:data.packed.map(({style,colour,size,quantity,cartonId,lineId})=>({style,colour,size,quantity,cartonId,lineId})),
  door:{widthMm:data.door.widthMm,heightMm:data.door.heightMm},payloadGrams:data.payloadGrams,volumeLimitM3:data.volumeLimitM3
 };
}
export function savePackingCopy(storage,basis,current,data,at){
 const lookup=key(basis,current),copy=checkedData(data);
 if(!Number.isFinite(Date.parse(at)))throw Error('Enter a valid review time.');
 const result=checkCheckedPacking({basis,current,...copy});
 const versions=packingCopies(storage,basis,current);
 if(versions.length>=30)throw Error('This PO already has 30 saved packing copies. Nothing was replaced.');
 const record={at,scope:result.scope,data:copy};
 storage.setItem(lookup,JSON.stringify([...versions,record]));
 return record;
}
export function openPackingCopy(storage,basis,current,index){
 const record=packingCopies(storage,basis,current)[index];
 if(!record||scope.some(k=>record.scope?.[k]!==current[k])||!Number.isFinite(Date.parse(record.at)))throw Error('This copy does not belong to the current checked PO.');
 const data=checkedData(record.data);
 if(data.cartons.length>50||data.cartons.some(c=>data.packed.filter(r=>r.cartonId.trim().toLowerCase()===c.id.trim().toLowerCase()).length>60))throw Error('This copy exceeds the supported packing screen size.');
 checkCheckedPacking({basis,current,...data});
 return data;
}
