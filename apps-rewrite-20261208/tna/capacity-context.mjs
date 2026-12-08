import {releaseLocal,releaseSession,onReleaseStorage} from "../release-store.mjs";
import {transferKey} from '../order/practice.mjs';
import {manualHandoffKey,readManualHandoff} from '../order/manual-handoff.mjs';
import {capacityProposalsKey} from '../capacity/checked-copies.mjs';
import {capacityForPlan} from '../capacity/to-plan.mjs';
export function connectCapacityContext(){
 const params=new URLSearchParams(location.search);
 if(!params.has('capacity'))return;
 const proposal={sourceCheckId:params.get('from'),version:Number(params.get('capacity'))};
 const box=document.getElementById('capacity-context'),status=document.getElementById('capacity-status'),summary=document.getElementById('capacity-summary');
 let context=null;
 try{context=JSON.parse(releaseSession.getItem(transferKey)??'null');}catch{}
 function render(){
  const po=context?.kind==='manual-po'?readManualHandoff(releaseLocal,context.sourceCheckId):null;
  const result=capacityForPlan(releaseLocal,po,proposal);
  box.hidden=false;status.textContent=result.state;
  summary.textContent=result.version?[
   'Proposal '+result.version,
   result.site+' / '+result.line,
   result.start+' to '+result.windowEnd,
   result.proposed.toLocaleString('en-US')+' proposed pieces',
   result.rate.toLocaleString('en-US')+' pieces per 480 min ('+result.basis.toLowerCase()+')',
   'Saved '+result.asOf.slice(0,16).replace('T',' ')+' UTC'
  ].join(' · '):'';
 }
 render();
 onReleaseStorage(event=>{
  if(event.key===manualHandoffKey||event.key===null||event.key===capacityProposalsKey(context??{}))render();
 });
 window.addEventListener('pageshow',render);
}
