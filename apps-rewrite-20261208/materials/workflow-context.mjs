import {releaseLocal,releaseSession,onReleaseStorage} from "../release-store.mjs";
import {transferKey} from '../order/practice.mjs';
import {manualHandoffKey,readManualHandoff} from '../order/manual-handoff.mjs';
import {materialJournalKey} from './checked-copies.mjs';
import {materialForWorkflow} from './to-workflow.mjs';
import {materialAmount} from './checked.mjs';
export function connectMaterialContext(){
 const params=new URLSearchParams(location.search);if(!params.has('material'))return;
 const ref={sourceCheckId:params.get('from'),version:Number(params.get('material'))};
 const card=document.getElementById('material-context'),status=document.getElementById('material-status'),data=document.getElementById('material-summary');
 let candidate=null;try{candidate=JSON.parse(releaseSession.getItem(transferKey)??'null');}catch{}
 const get=()=>candidate?.kind==='manual-po'?readManualHandoff(releaseLocal,candidate.sourceCheckId):null;
 function render(){
  const r=materialForWorkflow(releaseLocal,get(),ref);const fmt=v=>materialAmount(v).toLocaleString('en-US',{maximumFractionDigits:3})+' '+r.unit;
  card.hidden=false;status.textContent=r.state;
  data.textContent=r.version?[r.name,r.variant,'BOM '+r.bom,'Check '+r.version,'Reviewed as of '+r.asOf,
   fmt(r.required)+' required',fmt(r.allocated)+' allocated on record',fmt(r.currentQaCoverage)+' in QA-backed coverage',
   r.otherLocalClaim?'The same lot is claimed in another saved practice check.':''].filter(Boolean).join(' · '):'';
 }
 render();window.addEventListener('pageshow',render);
 onReleaseStorage(e=>{if([manualHandoffKey,materialJournalKey,null].includes(e.key))render();});
}
