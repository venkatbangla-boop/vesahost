import {maximumReferenceBytes,readLegacyReference} from './legacy-reference.mjs';
import {currentPracticeOrder,transferKey,revisionKey} from '../order/practice.mjs';
import {makePlanningReference} from '../order/snapshot.mjs';
import {buildMinutes,reviewMinutes,blankAmendment,listMinutes} from './minutes.mjs';
import {minutesRepository} from './minutes-store.mjs';
const el=id=>document.getElementById(id);
const names={sample:'Approved sample',materials:'Fabric and trims',measurements:'Measurements',safety:'Safety checks'};
const states=['Pending','Passed in practice','Failed in practice'];
let basis=null,active=null,current=null,opened=null,parent=null;
const versions=minutesRepository(indexedDB);
const signaling=typeof BroadcastChannel==='function'?new BroadcastChannel('vesa-rewrite-ppm-practice-versions'):null;
try{
 const candidate=JSON.parse(sessionStorage.getItem(transferKey)??'null');
 const plan=JSON.parse(sessionStorage.getItem('vesa.rewrite.practice.ppm-reference.v1')??'null');
 if(candidate&&plan){
  const current=makePlanningReference(candidate,currentPracticeOrder(localStorage)).reference;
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
 if(currentPracticeOrder(localStorage).revision===basis.revision)return true;
 for(const id of ['work','result','history'])el(id).hidden=true;
 el('start-guide').hidden=false;
  el('notice').textContent='This meeting uses an earlier PO revision. Recheck the current PO before review.';
 return false;
}
window.addEventListener('storage',event=>{if(event.key===revisionKey)currentScope();});
window.addEventListener('beforeprint',currentScope);
for(const [key,label] of Object.entries(names)){
 const p=document.createElement('p'),caption=document.createElement('label'),select=document.createElement('select');
 caption.htmlFor=key;caption.textContent=label;select.id=key;
 select.replaceChildren(...states.map(state=>{const option=document.createElement('option');option.textContent=state;return option;}));
 if(key!=='sample')select.value='Passed in practice';
 p.append(caption,select);el('checks').append(p);
}

function show(result,version=null){
  opened=version;
  el('work').hidden=Boolean(version);
  el('decision').textContent=result.recorded;
  el('readiness').textContent=result.readiness;
  el('release').textContent=result.release;
  el('version').textContent=version?'Saved version '+version.revision:'Unsaved practice draft';
  el('reasons').replaceChildren(...result.reasons.map(reason=>{const li=document.createElement('li');li.textContent=reason;return li;}));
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
    try{if(!await versions.exists(copy.id,basis)){blockRemoved();return;}current=null;show(reviewMinutes(copy,active),copy);}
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
  current=buildMinutes({basis,active,recorded:el('recorded').value,parent,id:crypto.randomUUID(),
    criteria:Object.fromEntries(Object.keys(names).map(key=>[key,el(key).value])),at:new Date().toISOString()});
  show(reviewMinutes(current,active));
 }catch(error){el('notice').textContent=error.message;}
});
el('meeting').addEventListener('input',()=>{if(!opened)el('result').hidden=true;current=null;});
el('save').addEventListener('click',async()=>{
 if(!current||!currentScope())return;
 try{const saving=current;await versions.put(saving);show(reviewMinutes(saving,active),saving);current=null;await displayHistory();}
 catch(error){if(error.message.includes('removed'))blockRemoved();else el('notice').textContent=error.message;}
});
el('amend').addEventListener('click',async()=>{
 if(!opened||!currentScope())return;
 if(!await versions.exists(opened.id,basis)){blockRemoved();return;}
 parent=opened;opened=null;current=null;
 const blank=blankAmendment();
 el('recorded').value=blank.recorded;
 for(const key of Object.keys(names))el(key).value=blank.criteria[key];
 el('result').hidden=true;el('work').hidden=false;
 el('notice').textContent='Amending saved version '+parent.revision+'. Review all requirements again.';
 el('recorded').focus();
});
el('print').addEventListener('click',async()=>{
 if(el('result').hidden||!currentScope())return;
 if(opened&&!await versions.exists(opened.id,basis)){blockRemoved();return;}
 document.body.dataset.printAllowed='yes';
 window.print();
});
window.addEventListener('afterprint',()=>{delete document.body.dataset.printAllowed;});
function blockRemoved(){
 current=null;opened=null;parent=null;
 delete document.body.dataset.printAllowed;
 el('result').hidden=true;el('work').hidden=true;
 el('new-draft').hidden=false;
 el('notice').textContent='This saved version was removed. Start a new draft to keep working.';
 displayHistory();
}
el('new-draft').addEventListener('click',()=>{
 if(!currentScope())return;
 const blank=blankAmendment();
 el('recorded').value=blank.recorded;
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
  const prior=listMinutes(localStorage,basis).sort((a,b)=>a.revision-b.revision);
  for(const copy of prior){reviewMinutes(copy,active);await versions.put(copy,{replay:true});}
 }catch{el('notice').textContent='Earlier practice copies could not all be reopened; originals were left unchanged.';}
 await displayHistory();
}
initialise();

let referenceRead=0;
function closeReference(){
 referenceRead++;
 el('legacy-preview').hidden=true;
 el('legacy-clear').hidden=true;
 for(const k of ['po','style','quantity','saved'])el('legacy-'+k).textContent='';
 el('legacy-message').textContent='';
}
el('legacy-file').addEventListener('change',async()=>{
 closeReference();const request=referenceRead,file=el('legacy-file').files[0];
 el('legacy-file').value='';
 if(!file)return;
 try{
  if(file.size>maximumReferenceBytes)throw Error('This saved copy is too large to preview.');
  const details=readLegacyReference(await file.text());
  if(request!==referenceRead)return;
  for(const [key,value] of Object.entries(details))el('legacy-'+key).textContent=value||'Not recorded';
  el('legacy-message').textContent='Reference only. No approvals, notes or attachments imported.';
  el('legacy-preview').hidden=false;el('legacy-clear').hidden=false;
 }catch(error){if(request===referenceRead)el('legacy-message').textContent=error.message;}
});
el('legacy-clear').addEventListener('click',()=>{closeReference();el('legacy-file').focus();});
