import {reviewMaterials} from './review.mjs';
const el=id=>document.getElementById(id),get=id=>Math.round(el(id).valueAsNumber*1000);
const scope={practice:true,orderId:'PRACTICE-01',revision:'R2',site:'Practice',material:'Jersey',unit:'g'};
const format=value=>value==null?'Unknown':(value/1000).toLocaleString('en-US',{maximumFractionDigits:3})+' kg';
el('material').addEventListener('submit',event=>{
 event.preventDefault();
 try{
  const checked=reviewMaterials({requirement:{...scope,bom:'V2',required:300000,usageReviewed:true},
   lot:{...scope,id:'Lot-1',bom:el('bom').value,qa:el('qa').value,booked:get('booked'),received:get('received'),assigned:get('assigned'),issued:get('issued')},
   otherAllocations:[{...scope,id:'Practice-other-order',lotId:'Lot-1',quantity:get('elsewhere')}]});
  el('status').textContent=checked.state;
  el('incoming').textContent=[checked.required,checked.booked,checked.received].map(format).join(' / ');
  el('allocation').textContent=[checked.assigned,checked.assignedElsewhere].map(format).join(' / ');
  el('result').textContent=[checked.reportedIssued,checked.shortage].map(format).join(' / ');
  el('release').textContent=checked.productionRelease;
  el('reasons').replaceChildren(...checked.reasons.map(reason=>{const li=document.createElement('li');li.textContent=reason;return li;}));
  el('report').hidden=false;el('notice').textContent='';el('report-title').focus();
 }catch(error){el('report').hidden=true;el('notice').textContent=error.message;}
});
el('material').addEventListener('input',()=>{el('report').hidden=true;el('notice').textContent='';});
el('print').addEventListener('click',()=>{if(!el('report').hidden)window.print();});
