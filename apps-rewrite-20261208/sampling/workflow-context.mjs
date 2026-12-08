import {releaseLocal,releaseSession,onReleaseStorage} from "../release-store.mjs";
import {transferKey} from '../order/practice.mjs';
import {manualHandoffKey,readManualHandoff} from '../order/manual-handoff.mjs';
import {sampleLedgerKey} from './sample-ledger.mjs';
import {sampleForWorkflow} from './to-workflow.mjs';

export function connectSampleContext(){
 const params=new URLSearchParams(location.search);if(!params.has('sample'))return;
 const ref={sourceCheckId:params.get('from'),id:params.get('sample'),event:params.get('sampleEvent')};
 const card=document.getElementById('sample-context'),status=document.getElementById('sample-status'),summary=document.getElementById('sample-context-summary');
 let candidate=null;try{candidate=JSON.parse(releaseSession.getItem(transferKey)??'null');}catch{}
 const pretty=d=>d.slice(0,16).replace('T',' ')+' UTC';
 function render(){
  const po=candidate?.kind==='manual-po'?readManualHandoff(releaseLocal,candidate.sourceCheckId):null;
  const r=sampleForWorkflow(releaseLocal,po,ref,new Date().toISOString().slice(0,16)+'Z');
  card.hidden=false;status.textContent=r.state;
  summary.textContent=r.sampleId?[r.kind,r.sampleId,'Spec '+r.specRevision,r.variant,
   'Happened '+pretty(r.occurred),'Known '+pretty(r.known),r.newerEvidence?'Newer evidence recorded since this reference was shared.':''].filter(Boolean).join(' · '):'';
 }
 render();window.addEventListener('pageshow',render);
 onReleaseStorage(e=>{if([manualHandoffKey,null,sampleLedgerKey(candidate??{})].includes(e.key))render();});
}
