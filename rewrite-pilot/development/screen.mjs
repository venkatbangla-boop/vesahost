import {createDraft,recipientBoard} from './board.mjs';
const el=id=>document.getElementById(id);
const source=Object.freeze({practice:true,id:'SOURCE-A',revision:'V2',buyer:'Practice Buyer A',label:'OLD-BRAND-ONLY-MARKER',
 fabric:'Cotton jersey',silhouette:'Classic crew tee',price:2.35,approval:'Approved',image:'OLD-BRAND-ONLY-PIXELS',pdf:'OLD-BRAND-ONLY-METADATA'});
const buyer='Practice Buyer B';
el('development').addEventListener('submit',event=>{
 event.preventDefault();
 try{
  const selected=['fabric','silhouette'].filter(key=>el(key).checked);
  const board=recipientBoard(createDraft({source,selected,buyer,id:'DRAFT-B',revision:'V1'}),buyer);
  el('identity').textContent=board.buyer+' · '+board.id+' · '+board.revision+' · '+board.status;
  el('details').replaceChildren(...board.detail.flatMap(item=>{
   const dt=document.createElement('dt'),dd=document.createElement('dd');dt.textContent=item.label;dd.textContent=item.value;return [dt,dd];
  }));
  el('approval').textContent=board.approval;
  el('report').hidden=false;el('notice').textContent='';el('report-title').focus();
 }catch(error){el('report').hidden=true;el('notice').textContent=error.message;}
});
el('development').addEventListener('input',()=>{el('report').hidden=true;el('notice').textContent='';});
el('print').addEventListener('click',()=>{if(!el('report').hidden)window.print();});
