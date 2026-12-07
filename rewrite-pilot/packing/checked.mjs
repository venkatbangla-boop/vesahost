import {factoryQuantities} from '../order/order.mjs';
import {checkPacking} from './check.mjs';

const scopes=['orderId','revision','site','sourceCheckId'];
function identity(record){return JSON.stringify(factoryQuantities(record.rows).map(r=>[r.style,r.colour,r.size,r.quantity]).sort());}
export function checkCheckedPacking({basis,current,packed,cartons,door,payloadGrams,volumeLimitM3}){
 if(basis?.practice!==true||current?.practice!==true||scopes.some(k=>!basis[k]||basis[k]!==current[k])||identity(basis)!==identity(current)){
  throw Error('This packing check belongs to an earlier checked PO. Open the current PO.');
 }
 const result=checkPacking({order:current.rows,packed,cartons,door,payloadGrams,volumeLimitM3});
 const quantitiesMatch=result.quantities.status==='Quantities match';
 const loadingChecksClear=result.doorState==='Upright door sizes pass'&&result.volumeFits===true&&result.payloadState==='Within limit';
 return {scope:Object.fromEntries(scopes.map(k=>[k,current[k]])),result,quantitiesMatch,loadingChecksClear,inspectionReleased:false,shipmentReleased:false};
}
