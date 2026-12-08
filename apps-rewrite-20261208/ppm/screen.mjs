import {releaseLocal,releaseSession,onReleaseStorage} from "../release-store.mjs";
import {connectSampleContext} from '../sampling/workflow-context.mjs';
import {connectMaterialContext} from '../materials/workflow-context.mjs';
import {mountLotPanel} from './lot-panel.mjs';
import {writeDraftCopy,readDraftCopy,maxDraftBytes} from './draft-copy.mjs';
import {currentPracticeOrder,transferKey,revisionKey} from '../order/practice.mjs';
import {manualHandoffKey,resolvePracticeTransfer} from '../order/manual-handoff.mjs';
import {buildMinutes,reviewMinutes,blankAmendment,listMinutes} from './minutes.mjs';
import {minutesRepository} from './minutes-store.mjs';
connectMaterialContext();connectSampleContext();
const el=id=>document.getElementById(id);
const names={sample:'Approved sample',materials:'Fabric and trims',measurements:'Measurements',safety:'Safety checks'};
const states=['Pending','Passed in practice','Failed in practice'];
let basis=null,active=null,current=null,opened=null,parent=null,transfer=null;
const versions=minutesRepository(indexedDB);
const signaling=typeof BroadcastChannel==='function'?new BroadcastChannel('vesa-rewrite-ppm-practice-versions'):null;
try{
 const candidate=JSON.parse(releaseSession.getItem(transferKey)??'null');
 transfer=candidate;
 const plan=JSON.parse(releaseSession.getItem('vesa.rewrite.practice.ppm-reference.v1')??'null');
 if(candidate&&plan){
  const current=resolvePracticeTransfer(releaseLocal,candidate,currentPracticeOrder(releaseLocal));
  if(current){
   active={...current,quantity:current.rows.reduce((sum,row)=>sum+row.quantity,0)};
   if(['orderId','revision','site','sourceCheckId','quantity','practice'].every(key=>plan[key]===active[key])){
    basis=plan;
    el('basis').textContent=basis.orderId+' · '+basis.revision+' · '+basis.site+' · '+basis.quantity+' pieces';
    el('source').textContent=el('basis').textContent;
    el('work').hidden=false;el('start-guide').hidden=true;
   }
  }
  if(!basis)el('notice').textContent='The planning reference is out of date.';
 }
}catch{el('notice').textContent='The planning reference could not be opened.';}
function currentScope(){
 if(!basis)return false;
 try{if(resolvePracticeTransfer(releaseLocal,transfer,currentPracticeOrder(releaseLocal))?.sourceCheckId===basis.sourceCheckId)return true;}catch{}
 for(const id of ['work','result','history','lot-review'])el(id).hidden=true;
 el('start-guide').hidden=false;
  el('notice').textContent=transfer?.kind==='manual-po'?'This meeting uses an earlier checked PO. Recheck the current PO before review.':'This meeting uses an earlier PO revision. Recheck the current PO before review.';
 return false;
}
onReleaseStorage(event=>{if(event.key===revisionKey||event.key===manualHandoffKey||event.key===null)currentScope();});
window.addEventListener('beforeprint',currentScope);
if(basis&&transfer?.kind==='manual-po'&&active.rows.length){
 const openBasis={...basis,rows:active.rows.filter(row=>row.quantity>0)};
 if(openBasis.rows.length){
  mountLotPanel(el('lot-panel'),openBasis,()=>currentScope()?{...active,rows:openBasis.rows}:null,el('lot-print-report'));
  el('lot-review').hidden=false;
 }
}

for(const [key,label] of Object.entries(names)){
 const p=document.createElement('p'),caption=document.createElement('label'),select=document.createElement('select');
 caption.htmlFor=key;caption.textContent=label;select.id=key;
 select.replaceChildren(...states.map(state=>{const option=document.createElement('option');option.textContent=state;return option;}));
 if(key!=='sample')select.value='Passed in practice';
 p.append(caption,select);el('checks').append(p);
}

function syncCondition(){
 const enabled=el('recorded').value==='Conditional GO';
 el('condition').hidden=!enabled;el('condition').disabled=!enabled;
}
el('recorded').addEventListener('change',syncCondition);
const conditionInputs=['quantity','limit','date','by','reason'];
function clearCondition(){for(const key of conditionInputs)el('condition-'+key).value='';syncCondition();}
const reviewNow=record=>reviewMinutes(record,active,{asOf:new Date().toISOString()});
function renderReasons(result){
  el('reasons').replaceChildren(...result.reasons.map(reason=>{const li=document.createElement('li');li.textContent=reason;return li;}));
}
function show(result,version=null){
  opened=version;
  el('work').hidden=Boolean(version);
  el('decision').textContent=result.recorded;
  el('readiness').textContent=result.readiness;
  el('release').textContent=result.release;
  const displayed=version??current, condition=displayed?.condition;
  el('minutes-lot').textContent=displayed?.lot??'Not recorded';
  el('minutes-signer').textContent=displayed?.signer?displayed.signer+' · Practice reference, not approval':'Not recorded';
  el('condition-summary').hidden=!condition;
  el('condition-summary').textContent=condition?'Reviewed scope: '+displayed.quantity+' pieces (limit '+condition.limit+') · Valid through '+condition.expires.slice(0,10)+' Bangladesh date · Practice reference: '+condition.by+' · '+condition.reason:'';
  el('version').textContent=version?'Saved version '+version.revision:'Unsaved practice draft';
  renderReasons(result);
  el('save').hidden=Boolean(version);
  el('amend').hidden=!version;
  el('remove').hidden=!version;
  el('notice').textContent='';el('result').hidden=false;el('result-title').focus();
}
async function displayHistory(){
 if(!basis)return;
 try{
  const copies=await versions.list(basis);
  el('history').hidden=!copies.length;
  el('saved').replaceChildren(...copies.map((copy,i)=>{
   const li=document.createElement('li'),button=document.createElement('button');
   button.textContent='Open minutes '+(i+1)+' · Version '+copy.revision;button.type='button';
   button.addEventListener('click',async()=>{
    try{if(!await versions.exists(copy.id,basis)){blockRemoved();return;}current=null;show(reviewNow(copy),copy);}
    catch{el('notice').textContent='This copy could not be opened.';}
   });
   li.append(button);return li;
  }));
 }catch{el('notice').textContent='Saved practice minutes are unavailable.';}
}
el('meeting').addEventListener('submit',event=>{
 event.preventDefault();
 if(!currentScope())return;
 try{
  const recorded=el('recorded').value;
  const conditional=recorded==='Conditional GO';
  const condition=conditional?{limit:el('condition-limit').valueAsNumber,expires:el('condition-date').value+'T23:59:59.999+06:00',
   by:el('condition-by').value.trim(),reason:el('condition-reason').value.trim()}:null;
  current=buildMinutes({basis,active,recorded,parent,id:crypto.randomUUID(),condition,lot:el('meeting-lot').value,signer:el('meeting-signer').value,quantity:conditional?el('condition-quantity').valueAsNumber:basis.quantity,
    criteria:Object.fromEntries(Object.keys(names).map(key=>[key,el(key).value])),at:new Date().toISOString()});
  show(reviewNow(current));
 }catch(error){el('notice').textContent=error.message;}
});
el('meeting').addEventListener('input',()=>{if(!opened)el('result').hidden=true;current=null;invalidateDraftUndo();});
el('save').addEventListener('click',async()=>{
 if(!current||!currentScope())return;
 try{const saving=current;await versions.put(saving);show(reviewNow(saving),saving);current=null;await displayHistory();}
 catch(error){if(error.message.includes('removed'))blockRemoved();else el('notice').textContent=error.message;}
});
el('amend').addEventListener('click',async()=>{
 if(!opened||!currentScope())return;
 if(!await versions.exists(opened.id,basis)){blockRemoved();return;}
 parent=opened;opened=null;current=null;
 el('meeting-lot').value=parent.lot??'Navy practice lot';el('meeting-lot').readOnly=true;
 el('load-draft').hidden=true;
 const blank=blankAmendment();
 el('meeting-signer').value='';
 el('recorded').value=blank.recorded;clearCondition();
 for(const key of Object.keys(names))el(key).value=blank.criteria[key];
 el('result').hidden=true;el('work').hidden=false;
 el('notice').textContent='Amending saved version '+parent.revision+'. Review all requirements again.';
 el('recorded').focus();
});
el('print').addEventListener('click',async()=>{
 if(el('result').hidden||!currentScope())return;
 if(opened&&!await versions.exists(opened.id,basis)){blockRemoved();return;}
 const report=opened??current;
 if(report){const r=reviewNow(report);el('readiness').textContent=r.readiness;el('release').textContent=r.release;renderReasons(r);}
 document.body.dataset.printAllowed='yes';
 window.print();
});
window.addEventListener('afterprint',()=>{delete document.body.dataset.printAllowed;});
function blockRemoved(){
 current=null;opened=null;parent=null;
 delete document.body.dataset.printAllowed;
 el('result').hidden=true;el('work').hidden=true;
 el('meeting-lot').readOnly=false;el('load-draft').hidden=false;el('new-draft').hidden=false;
 el('notice').textContent='This saved version was removed. Start a new draft to keep working.';
 displayHistory();
}
el('new-draft').addEventListener('click',()=>{
 if(!currentScope())return;
 const blank=blankAmendment();
 el('meeting-signer').value='';
 el('recorded').value=blank.recorded;clearCondition();
 for(const key of Object.keys(names))el(key).value=blank.criteria[key];
 el('work').hidden=false;el('new-draft').hidden=true;el('notice').textContent='New draft. Review all requirements again.';el('recorded').focus();
});
el('remove').addEventListener('click',()=>{if(opened&&currentScope()){el('removal').returnValue='';el('removal').showModal();}});
el('removal').addEventListener('close',async()=>{
 if(el('removal').returnValue!=='remove'||!opened||!currentScope())return;
 try{
  const id=opened.id;
  await versions.remove(id,basis);
  signaling?.postMessage({id});
  blockRemoved();
 }catch(error){el('notice').textContent=error.message;}
});
if(signaling)signaling.onmessage=event=>{
 if(event.data?.id===opened?.id||event.data?.id===parent?.id)blockRemoved();
 else displayHistory();
};
async function initialise(){
 if(!basis)return;
 try{
  const prior=listMinutes(releaseLocal,basis).sort((a,b)=>a.revision-b.revision);
  for(const copy of prior){reviewMinutes(copy,active);await versions.put(copy,{replay:true});}
 }catch{el('notice').textContent='Earlier practice copies could not all be reopened; originals were left unchanged.';}
 await displayHistory();
}
initialise();


let draftToken=0,importedDraft=null,draftUndo=null;
function invalidateDraftUndo(){draftUndo=null;el('undo-draft').hidden=true;}
function discardImport(){++draftToken;importedDraft=null;el('apply-draft').hidden=true;invalidateDraftUndo();el('draft-note').textContent='';}
const inputKeys=['meeting-lot','meeting-signer','recorded',...Object.keys(names),...conditionInputs.map(k=>'condition-'+k)];
el('download-draft').addEventListener('click',async()=>{
 if(!currentScope()||el('result').hidden)return;
 try{
  const record=opened??current;if(!record)return;
  if(opened&&!await versions.exists(opened.id,basis)){blockRemoved();return;}
  if(!currentScope())return;
  const blob=new Blob([writeDraftCopy(record)],{type:'application/octet-stream'});
  const url=URL.createObjectURL(blob),link=document.createElement('a');link.href=url;link.download='practice-meeting.vesappm-draft';link.click();
  setTimeout(()=>URL.revokeObjectURL(url),1000);
 }catch(error){el('notice').textContent=error.message;}
});
el('draft-file').addEventListener('change',async()=>{
 const file=el('draft-file').files[0];el('draft-file').value='';
 discardImport();const token=draftToken;
 if(!file||parent||!currentScope())return;
 try{
  if(file.size>maxDraftBytes)throw Error('This practice draft is too large.');
  const copy=readDraftCopy(await file.text(),basis);
  if(token!==draftToken||!currentScope()||parent)return;
  importedDraft=copy;el('draft-note').textContent='Earlier recorded decision: '+copy.previousDecision+'. Nothing applied. Signer and clearances do not carry over.';
  el('apply-draft').hidden=false;
 }catch(error){if(token===draftToken)el('draft-note').textContent=error.message;}
});
el('apply-draft').addEventListener('click',()=>{
 if(!currentScope()||!importedDraft||parent||opened)return;
 draftUndo=Object.fromEntries(inputKeys.map(id=>[id,el(id).value]));
 const blank=blankAmendment();
 el('meeting-lot').value=importedDraft.lot;el('meeting-signer').value='';
 el('recorded').value=blank.recorded;clearCondition();
 for(const key of Object.keys(names))el(key).value=blank.criteria[key];
 current=null;el('result').hidden=true;el('apply-draft').hidden=true;el('undo-draft').hidden=false;
 importedDraft=null;el('draft-note').textContent='Draft fields loaded. Review each prerequisite again before saving.';
});
el('undo-draft').addEventListener('click',()=>{
 if(!currentScope()||!draftUndo||parent||opened)return;
 for(const [id,value] of Object.entries(draftUndo))el(id).value=value;
 syncCondition();current=null;el('result').hidden=true;invalidateDraftUndo();
 el('draft-note').textContent='Previous unsaved fields restored. No saved minutes changed.';
});
