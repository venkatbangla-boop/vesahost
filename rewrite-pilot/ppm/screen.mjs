import {currentPracticeOrder,transferKey,revisionKey} from '../order/practice.mjs';
import {makePlanningReference} from '../order/snapshot.mjs';
import {buildMinutes,reviewMinutes,blankAmendment,saveMinutes,listMinutes} from './minutes.mjs';
const el=id=>document.getElementById(id);
const names={sample:'Approved sample',materials:'Fabric and trims',measurements:'Measurements',safety:'Safety checks'};
const states=['Pending','Passed in practice','Failed in practice'];
let basis=null,active=null,current=null,opened=null,parent=null;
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
    el('work').hidden=false;
   }
  }
  if(!basis)el('notice').textContent='The planning reference is out of date.';
 }
}catch{el('notice').textContent='The planning reference could not be opened.';}
function currentScope(){
 if(!basis)return false;
 if(currentPracticeOrder(localStorage).revision===basis.revision)return true;
 for(const id of ['work','result','history'])el(id).hidden=true;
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
  el('notice').textContent='';el('result').hidden=false;el('result-title').focus();
}
function displayHistory(){
 if(!basis)return;
 try{
  const copies=listMinutes(localStorage,basis);
  el('history').hidden=!copies.length;
  el('saved').replaceChildren(...copies.map((copy,i)=>{
   const li=document.createElement('li'),button=document.createElement('button');
   button.textContent='Open minutes '+(i+1)+' · Version '+copy.revision;button.type='button';
   button.addEventListener('click',()=>{
    try{current=null;show(reviewMinutes(copy,active),copy);}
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
el('save').addEventListener('click',()=>{
 if(!current||!currentScope())return;
 try{saveMinutes(localStorage,current);show(reviewMinutes(current,active),current);current=null;displayHistory();}
 catch(error){el('notice').textContent=error.message;}
});
el('amend').addEventListener('click',()=>{
 if(!opened||!currentScope())return;
 parent=opened;opened=null;current=null;
 const blank=blankAmendment();
 el('recorded').value=blank.recorded;
 for(const key of Object.keys(names))el(key).value=blank.criteria[key];
 el('result').hidden=true;el('work').hidden=false;
 el('notice').textContent='Amending saved version '+parent.revision+'. Review all requirements again.';
 el('recorded').focus();
});
el('print').addEventListener('click',()=>{if(!el('result').hidden&&currentScope())window.print();});
displayHistory();
