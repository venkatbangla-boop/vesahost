import {checkCheckedPacking} from './checked.mjs';
const fields=['orderId','revision','site','sourceCheckId'];
export const packingTransferPointer='vesa.rewrite.shipment.packing-pointer.v1';
const recordKey=id=>'vesa.rewrite.shipment.packing-record.v1:'+id;
const token=value=>typeof value==='string'&&/^[a-zA-Z0-9-]{1,80}$/.test(value);
const same=(a,b)=>b?.practice===true&&fields.every(k=>a?.[k]&&a[k]===b[k]);
const dataOnly=data=>({
 cartons:data.cartons.map(({id,label,lengthMm,widthMm,heightMm,grossGrams})=>({id,label,lengthMm,widthMm,heightMm,grossGrams})),
 packed:data.packed.map(({style,colour,size,quantity,cartonId,lineId})=>({style,colour,size,quantity,cartonId,lineId})),
 door:{widthMm:data.door.widthMm,heightMm:data.door.heightMm},payloadGrams:data.payloadGrams,volumeLimitM3:data.volumeLimitM3
});
function resultFor(current,data){
 const check=checkCheckedPacking({basis:current,current,...data});
 if(!check.quantitiesMatch)throw Error('Match packing quantities by style, colour and size before opening Shipment.');
 return {
  measurementState:check.loadingChecksClear?'Entered measurements within limits':'Check loading measurements',
  physicalCartons:check.result.physicalCount,
  packedPieces:data.packed.reduce((sum,r)=>sum+r.quantity,0),
  inspectionReleased:false,shipmentReleased:false,departureVerified:false
 };
}
export function publishPackingTransfer(storage,{id,at,basis,current,data}){
 if(!same(basis,current))throw Error('Open the current checked PO before opening Shipment.');
 if(!token(id)||!Number.isFinite(Date.parse(at))||storage.getItem(recordKey(id))!==null)throw Error('Create a new practice packing reference.');
 const permitted=dataOnly(data);resultFor(current,permitted);
 const scope=Object.fromEntries(fields.map(k=>[k,current[k]]));
 const record={id,at,scope,data:permitted};
 // Record is immutable. The pointer is updated only after the complete record was saved.
 storage.setItem(recordKey(id),JSON.stringify(record));
 storage.setItem(packingTransferPointer,JSON.stringify({id,scope}));
 return id;
}
export function readPackingTransfer(storage,{id,current}){
 if(!token(id))throw Error('Open Shipment from the current Packing check.');
 const pointer=JSON.parse(storage.getItem(packingTransferPointer)??'null');
 if(pointer?.id!==id||!same(pointer.scope,current))throw Error('This packing list is no longer current. Reopen it from Packing.');
 const record=JSON.parse(storage.getItem(recordKey(id))??'null');
 if(record?.id!==id||!same(record.scope,current)||!Number.isFinite(Date.parse(record.at)))throw Error('The packing reference could not be validated.');
 const recordData=dataOnly(record.data);
 const result=resultFor(current,recordData);
 return {id,at:record.at,scope:record.scope,cartons:recordData.cartons,packed:recordData.packed,...result};
}

const sortedJson=rows=>rows.map(row=>JSON.stringify(row)).sort();
const fingerprint=({cartons,packed,door,payloadGrams,volumeLimitM3})=>JSON.stringify([
 sortedJson(cartons),sortedJson(packed.map(({lineId,...row})=>row)),door,payloadGrams,volumeLimitM3
]);
export function ensurePackingTransfer(storage,request){
 const {basis,current,data}=request;
 if(!same(basis,current))throw Error('Open the current checked PO before opening the next app.');
 const permitted=dataOnly(data);resultFor(current,permitted);
 const pointer=JSON.parse(storage.getItem(packingTransferPointer)??'null');
 const earlier=token(pointer?.id)&&same(pointer.scope,current)?
  JSON.parse(storage.getItem(recordKey(pointer.id))??'null'):null;
 if(earlier?.id===pointer?.id&&earlier&&same(earlier.scope,current)&&Number.isFinite(Date.parse(earlier.at))&&fingerprint(dataOnly(earlier.data))===fingerprint(permitted))return earlier.id;
 return publishPackingTransfer(storage,request);
}
