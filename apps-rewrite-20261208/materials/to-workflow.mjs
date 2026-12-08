import {currentMaterialCheck} from './checked-copies.mjs';
export function materialForWorkflow(storage,po,reference){
 if(po?.practice!==true||reference?.sourceCheckId!==po.sourceCheckId)return {state:'Open Materials for the current checked PO.'};
 if(!Number.isSafeInteger(reference.version)||reference.version<1)return {state:'Open a saved material check first.'};
 try{
  const copy=currentMaterialCheck(storage,po,reference.version);
  if(!copy)return {state:'This material check was replaced or is unavailable. Reopen it from Materials.'};
  const r=copy.result;
  return {state:r.state,version:copy.version,asOf:r.asOf,name:r.name,bom:r.bom,unit:r.unit,
   variant:[copy.variant.style,copy.variant.colour,copy.variant.size].join(' / '),required:r.required,allocated:r.allocated,
   currentQaCoverage:r.eligible,otherLocalClaim:r.lots.some(l=>l.notes.includes('Same lot claimed in another saved practice check')),
   applyToPlan:false,applyToReadiness:false,materialsReleased:false};
 }catch{return {state:'This material check could not be reviewed for the current PO.'};}
}
