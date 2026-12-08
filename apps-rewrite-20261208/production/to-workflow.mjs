import {movementCopy} from './movement-journal.mjs';
export function movementForWorkflow(storage,po,reference){
 if(po?.practice!==true||reference?.sourceCheckId!==po.sourceCheckId)return {state:'Open Production Tracker for the current checked PO.'};
 if(typeof reference.id!=='string'||!/^[A-Za-z0-9-]{1,80}$/.test(reference.id))return {state:'Open a saved production observation.'};
 try{
  const record=movementCopy(storage,po,reference.id);
  if(!record.current)return {state:'A newer observation replaces this one. Open the current movement from Production Tracker.'};
  const r=record.result;
  return {state:r.state,disposition:'Reported quantities only · transfer not verified',savedAt:record.at,
   variant:[record.input.variant.style,record.input.variant.colour,record.input.variant.size].join(' / '),
   line:r.line,lot:r.lot,transfer:r.transferId,reportedSent:r.reportedSent,reportedReceived:r.reportedReceived,
   difference:r.difference,good:r.good,rejected:r.rejected,held:r.held,
   applyToPlan:false,applyToPacking:false,release:false};
 }catch{return {state:'This movement is not available for the current PO.'};}
}
