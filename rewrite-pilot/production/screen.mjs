import {compareTransfer,addTransferObservation} from './transfer.mjs';
const el=id=>document.getElementById(id),get=id=>el(id).valueAsNumber;
const scope={practice:true,orderId:'PRACTICE-01',revision:'R2',site:'Practice factory',lot:'Lot A',transferId:'T1'};
let history=[];
el('transfer').addEventListener('submit',event=>{
 event.preventDefault();
 try{
  const sender={...scope,stage:'Cutting',opening:0,received:get('cut'),sent:get('cut'),rejects:0,held:0};
  const receiver={...scope,stage:'Sewing',opening:0,received:get('received'),sent:get('good'),rejects:get('reject'),held:get('hold')};
  const next=addTransferObservation({scope,previous:history,event:{id:crypto.randomUUID(),source:el('source').value,sender,receiver}});
  const out=compareTransfer({scope,sender,receiver});
  history=next;
  el('status').textContent=out.difference?Math.abs(out.difference)+' pieces not matched':out.state;
  el('transfer-result').textContent=out.cuttingSent+' / '+out.sewingReceived;
  el('wip').textContent=out.cuttingClosing+' / '+out.sewingClosing;
  el('breakdown').textContent=out.receiverGood+' / '+out.receiverRejects+' / '+out.receiverHeld;
  el('authority').textContent=out.authority;
  el('history-list').replaceChildren(...history.map((item,i)=>{
   const li=document.createElement('li');li.textContent='Observation '+(i+1)+': '+item.sender.sent+' sent / '+item.receiver.received+' received';return li;
  }));
  el('history').hidden=false;el('report').hidden=false;el('notice').textContent='';el('report-title').focus();
 }catch(error){el('report').hidden=true;el('notice').textContent=error.message;}
});
el('transfer').addEventListener('input',()=>{el('notice').textContent='';el('report').hidden=true;});
el('print').addEventListener('click',()=>{if(!el('report').hidden)window.print();});
