import {practiceOrder,revisionKey} from '../order/practice.mjs';
import {checkPacking} from '../packing/check.mjs';
export {revisionKey};
export const shipmentManifestKey='vesa.rewrite.practice.shipment-manifest.v1';
export function shipmentManifest({sequence,packed,cartons}){
 if(!Number.isSafeInteger(sequence)||sequence<1||cartons?.length!==7||packed?.length!==7)throw Error('Packing list is incomplete.');
 const order=practiceOrder();
 const check=checkPacking({order:order.rows,packed,cartons,door:{widthMm:550,heightMm:400},payloadGrams:70000,volumeLimitM3:1});
 if(check.quantities.status!=='Quantities match')throw Error('Match every size against the PO before sharing the packing list.');
 const boxes=cartons.map(c=>{
  const lines=packed.filter(r=>r.cartonId.trim().toLowerCase()===c.id.trim().toLowerCase());
  return {id:c.id,label:c.label,pieces:lines.reduce((sum,r)=>sum+r.quantity,0)};
 });
 return {sequence,orderId:order.orderId,revision:order.revision,boxes,qty:boxes.reduce((sum,r)=>sum+r.pieces,0)};
}
export function readShipmentSnapshot(storage,sequence){
 try{
  const raw=JSON.parse(storage.getItem(shipmentManifestKey));
  if(!raw||raw.sequence!==sequence||storage.getItem(revisionKey)==='R3')return null;
  return shipmentManifest(raw);
 }catch{return null;}
}
