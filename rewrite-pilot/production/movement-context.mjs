import {transferKey} from '../order/practice.mjs';
import {manualHandoffKey,readManualHandoff} from '../order/manual-handoff.mjs';
import {movementJournalKey} from './movement-journal.mjs';
import {movementForWorkflow} from './to-workflow.mjs';
export function connectMovementContext(){
 const params=new URLSearchParams(location.search);
 if(!params.has('movement'))return;
 const reference={sourceCheckId:params.get('from'),id:params.get('movement')};
 const card=document.getElementById('movement-context'),status=document.getElementById('movement-status'),summary=document.getElementById('movement-summary');
 let candidate=null;
 try{candidate=JSON.parse(sessionStorage.getItem(transferKey)??'null');}catch{}
 const get=()=>candidate?.kind==='manual-po'?readManualHandoff(localStorage,candidate.sourceCheckId):null;
 function render(){
  const r=movementForWorkflow(localStorage,get(),reference);
  card.hidden=false;status.textContent=r.state;
  summary.textContent=r.savedAt?[
   r.variant,r.line+' / '+r.lot+' / '+r.transfer,
   r.reportedSent+' sent, '+r.reportedReceived+' received',
   r.good+' good / '+r.rejected+' rejected / '+r.held+' held',
   'Saved '+r.savedAt.slice(0,16).replace('T',' ')+' UTC',
   r.disposition
  ].join(' · '):'';
 }
 window.addEventListener('storage',e=>{if(e.key===manualHandoffKey||e.key===null||e.key===movementJournalKey(candidate??{}))render();});
 window.addEventListener('pageshow',render);
 render();
}
