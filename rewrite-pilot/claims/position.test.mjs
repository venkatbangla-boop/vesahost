import {test} from 'node:test';
import assert from 'node:assert/strict';
import {claimPosition} from './position.mjs';
const scope={practice:true,claim:'C1',poRevision:'R2',lot:'Lot A',currency:'USD'};
const event=(id,kind,amount,effective,props={})=>({scope,id,kind,amount,effective,known:effective,source:'Practice case',reviewed:true,...props});
const agreement=event('a','Agreement',8000,'2026-10-17');
const receipt=event('b','Reviewed receipt',3000,'2026-10-19',{agreementId:'a'});
const input={scope,events:[agreement,receipt],asOf:'2026-10-20',knownAt:'2026-10-20'};
test('October 18 balance is reproducible later and receipt applies only on its date',()=>{
 assert.equal(claimPosition({...input,asOf:'2026-10-18'}).open,8000);
 assert.equal(claimPosition({...input,knownAt:'2026-10-18'}).open,8000);
 assert.equal(claimPosition(input).open,5000);
});
test('draft credit does not reduce balance, duplicate receipt is blocked',()=>{
 const out=claimPosition({...input,events:[agreement,{...receipt,kind:'Draft credit'}]});
 assert.equal(out.drafts,3000);assert.equal(out.open,8000);
 assert.throws(()=>claimPosition({...input,events:[agreement,receipt,receipt]}),TypeError);
});
test('withdrawal or new revision cannot preserve obsolete settlement scope',()=>{
 const next=claimPosition({...input,events:[...input.events,event('c','Withdrawal',0,'2026-10-20')]});
 assert.equal(next.state,'Agreement withdrawn');assert.equal(next.open,null);
 const revised=claimPosition({...input,events:[...input.events,event('c','Agreement',6000,'2026-10-20')]});
 assert.equal(revised.open,6000);assert.equal(revised.receipt,0);
 assert.match(revised.release,/No credit/);
});
