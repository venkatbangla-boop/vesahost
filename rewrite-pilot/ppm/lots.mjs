import {factoryQuantities} from '../order/order.mjs';
import {reviewMeeting} from './readiness.mjs';

const scope=['orderId','revision','site','sourceCheckId','practice'];
const exact=(a,b)=>a?.practice===true&&scope.every(k=>a[k]&&a[k]===b?.[k]);
const variant=row=>JSON.stringify([row.style,row.colour,row.size]);
const stateHold=(recorded,reason)=>({recorded,readiness:'HOLD',release:'Not authorised',reasons:[reason]});
const validId=id=>typeof id==='string'&&/^[A-Z0-9-]{1,48}$/.test(id);

/** Practice-only lot readiness; never grants cutting, production or shipment authority. */
export function reviewLots({basis,active,lots,at}){
 if(!exact(basis,active)||!Array.isArray(basis.rows)||!Array.isArray(active.rows))throw Error('Reopen the current checked purchase order before reviewing lots.');
 if(!Array.isArray(lots)||!lots.length||lots.length>60||!Number.isFinite(Date.parse(at)))throw Error('Enter valid lots and a review time.');
 const planned=factoryQuantities(basis.rows),current=factoryQuantities(active.rows);
 const totals=rows=>JSON.stringify(rows.map(r=>[variant(r),r.quantity]).sort());
 if(totals(planned)!==totals(current))throw Error('The current size scope does not match this plan.');
 const available=new Map(current.map(r=>[variant(r),r.quantity])),ids=new Set(),allocated=new Map();
 const normalized=lots.map(row=>{
  if(!validId(row?.id)||ids.has(row.id))throw Error('Each lot needs a unique reference.');
  ids.add(row.id);
  if(!Array.isArray(row.rows)||!row.rows.length)throw Error('Enter the sizes allocated to each lot.');
  const lines=factoryQuantities(row.rows);
  if(lines.length!==row.rows.length)throw Error('Combine duplicate size rows before reviewing a lot.');
  for(const line of lines){
   const k=variant(line);
   if(!available.has(k)||line.quantity<1)throw Error('A lot contains a size or quantity outside the checked PO.');
   allocated.set(k,(allocated.get(k)??0)+line.quantity);
   if(allocated.get(k)>available.get(k))throw Error('Lot quantities exceed the checked PO for '+line.style+' / '+line.colour+' / '+line.size+'.');
  }
  return {...row,rows:lines,quantity:lines.reduce((sum,line)=>sum+line.quantity,0)};
 });
 const results=normalized.map(lot=>{
  const meeting=lot.meeting;
  if(!meeting)return {lot:lot.id,quantity:lot.quantity,...stateHold('Not recorded','No evidence for this lot.')};
  if(!exact(meeting.scope,active)||meeting.lot!==lot.id||!Array.isArray(meeting.rows)||totals(factoryQuantities(meeting.rows))!==totals(lot.rows)){
   return {lot:lot.id,quantity:lot.quantity,...stateHold(meeting.recorded,'Recorded evidence belongs to a different lot, revision or size scope.')};
  }
  const eligible=lot.rows.reduce((sum,line)=>sum+available.get(variant(line)),0);
  const bound={...basis,quantity:eligible};
  const result=reviewMeeting({basis:bound,active:{...active,quantity:eligible},recorded:meeting.recorded,criteria:meeting.criteria,condition:meeting.condition,quantity:lot.quantity,at});
  return {lot:lot.id,quantity:lot.quantity,...result};
 });
 return {lots:results,unallocated:current.map(r=>({...r,quantity:r.quantity-(allocated.get(variant(r))??0)})).filter(r=>r.quantity>0),productionAuthorised:0};
}
