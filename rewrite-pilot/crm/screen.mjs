import {prepareAccount,recipientSummary} from './buyers.mjs';
const el=id=>document.getElementById(id);
const account={id:'PRACTICE-01',name:'Practice Buyer',segment:'Apparel retailer',practice:true};
const contact={id:'C1',accountId:account.id,email:'demo-buyer@example.invalid',phone:'+1 202 555 0142',consentEvidence:'PRIVATE-CONSENT-MARKER'};
let current=null;
el('buyer').addEventListener('submit',event=>{
 event.preventDefault();
 try{
  current=prepareAccount({account,contact:{...contact,suppressed:el('optout').checked},stage:el('stage').value,
   evidence:el('evidence').value?{date:el('evidence').value,source:'PRIVATE-EVIDENCE-MARKER'}:null,followUp:el('followup').value||null});
  el('next').textContent=current.followUpStatus+(current.followUp?' · '+current.followUp:'');
  el('sent').textContent=current.sending;
  el('internal').hidden=false;el('notice').textContent='';el('report').hidden=true;
 }catch(error){current=null;el('internal').hidden=true;el('report').hidden=true;el('notice').textContent=error.message;}
});
el('buyer').addEventListener('input',()=>{current=null;el('internal').hidden=true;el('report').hidden=true;el('notice').textContent='';});
el('preview').addEventListener('click',()=>{
 if(!current)return;
 const summary=recipientSummary(current);
 el('name').textContent=summary.name;
 el('segment').textContent=summary.segment;
 el('public-stage').textContent=summary.stage;
 el('report').hidden=false;el('report-title').focus();
});
el('print').addEventListener('click',()=>{if(!el('report').hidden)window.print();});
