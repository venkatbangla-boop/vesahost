import test from 'node:test';import assert from 'node:assert/strict';
import {saveAccount,saveContact,recordEvent,accountReview,crmRows,backupCRM,restoreCRM} from './checked.mjs';
const mem=()=>{const a=new Map();return {getItem:k=>a.get(k),setItem:(k,v)=>a.set(k,v)}};
const contact={person:'PRIVATE-PERSON',role:'Buying',email:'buyer@example.invalid',phone:'+1 202 555 0101',source:'PRIVATE-SOURCE'};
const action={at:'2026-12-01',known:'2026-12-02',ref:'PRIVATE-EVENT'};
test('duplicate contact rejected, opt-out blocks new and prior local tasks',()=>{
 const s=mem(),id=saveAccount(s,{name:'Buyer A',country:'Mexico'}),other=saveAccount(s,{name:'Buyer B',country:'Chile'}),c=saveContact(s,id,contact);
 assert.throws(()=>saveContact(s,other,contact),/already recorded/);
 assert.throws(()=>saveContact(s,other,{...contact,email:'person@example.com'}),/synthetic email/);
 recordEvent(s,id,{...action,kind:'Local follow-up',due:'2026-12-05',contact:c});
 assert.deepEqual(accountReview(s,id,'2026-12-03').followups,['2026-12-05']);
 recordEvent(s,id,{...action,at:'2026-12-04',known:'2026-12-04',ref:'OPT-OUT',kind:'Suppress contact',contact:c});
 assert.deepEqual(accountReview(s,id,'2026-12-03').followups,[]);
 assert.throws(()=>recordEvent(s,id,{...action,ref:'FOLLOW-2',kind:'Local follow-up',due:'2026-12-05',contact:c}),/suppressed/);
});
test('earlier stage excludes later-known evidence and exports omit contacts',()=>{
 const s=mem(),id=saveAccount(s,{name:'Buyer A',country:'Mexico'});
 saveContact(s,id,contact);
 recordEvent(s,id,{...action,kind:'Stage update',stage:'Researching'});
 assert.equal(accountReview(s,id,'2026-12-01').stage,'New');
 const r=accountReview(s,id,'2026-12-02');assert.equal(r.stage,'Researching');
 assert.doesNotMatch(JSON.stringify(crmRows(r)),/PRIVATE|555|example.invalid/);
 const b=backupCRM(s),fresh=mem();assert.match(b,/PRIVATE-SOURCE/);
 assert.equal(restoreCRM(fresh,b),1);
 assert.throws(()=>restoreCRM(fresh,b),/empty/);
 assert.equal(accountReview(fresh,1,'2026-12-02').contacts[0].email,'buyer@example.invalid');
});
