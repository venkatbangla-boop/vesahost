import {practiceOrder,transferKey} from '../order/practice.mjs';
import {makePlanningReference} from '../order/snapshot.mjs';
import {reviewMeeting} from './readiness.mjs';
const el=id=>document.getElementById(id);
const names={sample:'Approved sample',materials:'Fabric and trims',measurements:'Measurements',safety:'Safety checks'};
const states=['Pending','Passed in practice','Failed in practice'];
let basis=null,active=null;
try{
 const candidate=JSON.parse(sessionStorage.getItem(transferKey)??'null');
 const plan=JSON.parse(sessionStorage.getItem('vesa.rewrite.practice.ppm-reference.v1')??'null');
 if(candidate&&plan){
  const current=makePlanningReference(candidate,practiceOrder()).reference;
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
for(const [key,label] of Object.entries(names)){
 const p=document.createElement('p'),caption=document.createElement('label'),select=document.createElement('select');
 caption.htmlFor=key;caption.textContent=label;select.id=key;
 select.replaceChildren(...states.map(state=>{const option=document.createElement('option');option.textContent=state;return option;}));
 if(key!=='sample')select.value='Passed in practice';
 p.append(caption,select);el('checks').append(p);
}
el('meeting').addEventListener('submit',event=>{
 event.preventDefault();
 if(!basis)return;
 try{
  const result=reviewMeeting({basis,active,recorded:el('recorded').value,quantity:basis.quantity,
   criteria:Object.fromEntries(Object.keys(names).map(key=>[key,el(key).value])),at:new Date().toISOString()});
  el('decision').textContent=result.recorded;el('readiness').textContent=result.readiness;el('release').textContent=result.release;
  el('reasons').replaceChildren(...result.reasons.map(reason=>{const li=document.createElement('li');li.textContent=reason;return li;}));
  el('notice').textContent='';el('result').hidden=false;el('result-title').focus();
 }catch(error){el('notice').textContent=error.message;}
});
el('meeting').addEventListener('input',()=>{el('result').hidden=true;});
el('print').addEventListener('click',()=>{if(!el('result').hidden)window.print();});
