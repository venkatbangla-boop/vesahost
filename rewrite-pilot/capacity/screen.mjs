import {evaluateCapacity,makeProposal} from './calculate.mjs';
const el=id=>document.getElementById(id),get=id=>el(id).valueAsNumber,format=n=>n==null?'Unknown':n.toLocaleString('en-US')+' pieces';
const scope={practice:true,factory:'Practice factory',site:'North',line:'Line 1',week:'2026-W50',rateVersion:'R1'};
let result=null, proposals=[];
el('capacity').addEventListener('submit',event=>{
 event.preventDefault();
 try{
  result=evaluateCapacity({scope,piecesPerDay:el('rate').value===''?null:get('rate'),workingDays:get('working'),shutdownDays:get('shutdown'),
   commitments:[{scope,id:'practice-existing',state:'Confirmed in practice',quantity:get('committed')}],requested:get('request')});
  const fields={result:result.state,total:format(result.capacity),locked:format(result.committed),remaining:format(result.remaining),shortfall:format(result.shortfall)};
  for(const [key,value] of Object.entries(fields))el(key).textContent=value;
  el('save').hidden=result.state!=='Fits listed capacity';
  el('report').hidden=false;el('notice').textContent='';el('result-title').focus();
 }catch(error){result=null;el('report').hidden=true;el('notice').textContent=error.message;}
});
el('capacity').addEventListener('input',()=>{result=null;el('report').hidden=true;el('notice').textContent='';});
el('save').addEventListener('click',()=>{
 if(!result?.requested)return;
 try{
  proposals=[...proposals,makeProposal(result,scope,crypto.randomUUID())];
  el('proposal-list').replaceChildren(...proposals.map((proposal,i)=>{
   const li=document.createElement('li');li.textContent='Proposal '+(i+1)+': '+format(proposal.quantity)+' · Not booked';return li;
  }));
  el('saved').hidden=false;el('save').hidden=true;
 }catch(error){el('notice').textContent=error.message;}
});
el('print').addEventListener('click',()=>{if(!el('report').hidden)window.print();});
