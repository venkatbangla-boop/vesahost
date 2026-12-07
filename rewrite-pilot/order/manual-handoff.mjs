import {checkManualOrder} from './manual.mjs';
import {makePlanningReference,reopenCheck} from './snapshot.mjs';

export const manualHandoffKey='vesa.rewrite.practice.manual-handoff.v1';
const rowKey=row=>JSON.stringify([row.style,row.colour,row.size,row.quantity]);
const rowsMatch=(a,b)=>Array.isArray(a)&&Array.isArray(b)&&a.length===b.length&&
 JSON.stringify(a.map(rowKey).sort())===JSON.stringify(b.map(rowKey).sort());
const sameScope=(a,b)=>a.orderId===b.orderId&&a.revision===b.revision&&a.site===b.site&&rowsMatch(a.original,b.original)&&rowsMatch(a.draft,b.draft);

/** This is a browser-local practice reference, not a live approval or a signature. */
export function publishManualHandoff(storage,data,checked){
 const checkedCopy=reopenCheck(checked);
 const rebuilt=checkManualOrder(data.input,data.lines,{id:checkedCopy.id,checkedAt:checkedCopy.checkedAt}).copy;
 if(!sameScope(rebuilt,checkedCopy))throw Error('The draft changed. Check it again before planning.');
 const {reference}=makePlanningReference(rebuilt,{orderId:rebuilt.orderId,revision:rebuilt.revision,site:rebuilt.site,rows:rebuilt.original});
 if(!reference)throw Error('Resolve quantity differences before planning.');
 const entry={format:1,kind:'manual-po',data,snapshot:rebuilt};
 storage.setItem(manualHandoffKey,JSON.stringify(entry));
 return reference;
}

export function readManualPlanningInputs(storage,sourceCheckId){
 try{
  if(typeof sourceCheckId!=='string'||!sourceCheckId)return null;
  const entry=JSON.parse(storage.getItem(manualHandoffKey)??'null');
  if(entry?.format!==1||entry.kind!=='manual-po'||entry.snapshot?.id!==sourceCheckId)return null;
  const candidate=reopenCheck(entry.snapshot);
  const rebuilt=checkManualOrder(entry.data.input,entry.data.lines,{id:candidate.id,checkedAt:candidate.checkedAt}).copy;
  if(!sameScope(candidate,rebuilt))return null;
  const active={orderId:rebuilt.orderId,revision:rebuilt.revision,site:rebuilt.site,rows:rebuilt.original};
  const {reference}=makePlanningReference(rebuilt,active);
  return reference?{saved:rebuilt,active,reference}:null;
 }catch{return null;}
}

export const readManualHandoff=(storage,sourceCheckId)=>readManualPlanningInputs(storage,sourceCheckId)?.reference??null;

/** Only an explicitly tagged manual pointer can select the manual practice register. */
export function resolvePracticeTransfer(storage,candidate,demoOrder){
 if(!candidate)return null;
 if(candidate.kind==='manual-po')return readManualHandoff(storage,candidate.sourceCheckId);
 return makePlanningReference(candidate,demoOrder).reference;
}
