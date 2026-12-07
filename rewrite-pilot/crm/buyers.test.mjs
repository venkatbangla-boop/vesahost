import {test} from 'node:test';
import assert from 'node:assert/strict';
import {prepareAccount,recipientSummary,contactRelationship} from './buyers.mjs';
const account={practice:true,id:'PRACTICE-01',name:'Practice Buyer',segment:'Apparel retailer'};
const contact={id:'P1',accountId:account.id,email:'demo-buyer@example.invalid',phone:'+1 202 555 0142',consentEvidence:'PRIVATE-CONSENT-MARKER'};
const inputs={account,contact,stage:'Enquiry recorded',evidence:{date:'2026-12-07',source:'PRIVATE-EVIDENCE-MARKER'},followUp:'2026-12-08'};
test('recipient report omits personal and evidence fields while original keeps them',()=>{
 const internal=prepareAccount(inputs), out=recipientSummary(internal);
 assert.equal(internal.contact.email,contact.email);
 assert.doesNotMatch(JSON.stringify(out),/example\.invalid|555 0142|PRIVATE|2026-12-08/);
 assert.equal(out.stage,'Enquiry recorded');
});
test('opt-out blocks local follow-up without falsely claiming delivery',()=>{
 const result=prepareAccount({...inputs,contact:{...contact,suppressed:true}});
 assert.equal(result.followUp,null);assert.equal(result.followUpStatus,'Follow-up blocked: opted out');assert.equal(result.sending,'Nothing sent');
 assert.throws(()=>prepareAccount({...inputs,evidence:{date:'',source:'No date'}}),TypeError);
});
test('duplicate mailboxes never auto-merge unrelated accounts',()=>{
 assert.equal(contactRelationship(contact,{...contact,id:'P2',accountId:'PRACTICE-02'}),'Possible duplicate; review identity');
 assert.equal(contactRelationship(contact,contact),'Same record');
});
