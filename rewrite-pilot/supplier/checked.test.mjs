import test from 'node:test';import assert from 'node:assert/strict';
import {checkedComparison,saveComparison,openComparison,shareRows} from './checked.mjs';
const q={spec:'Jersey R1',currency:'EUR',unit:'yard',chargeScope:'FOB',deliveryPoint:'Practice port',unitPrice:'1.9000',charges:'0',orderQuantity:'500',minimum:'300',issue:'2026-12-07',validThrough:'2026-12-09',source:'PRIVATE'};
const compare=(delta={},asOf='2026-12-08')=>checkedComparison({revision:'R1',asOf,quotes:[q,{...q,unitPrice:'2.0000',...delta}]});
test('rank only equivalent priced basis and keep ties',()=>{
 assert.deepEqual(compare().rows.map(r=>r.relative),[0,1000]);assert.deepEqual(compare({unitPrice:'1.9'}).rows.map(r=>r.relative),[0,0]);
 for(const change of [{currency:'USD'},{unit:'kg'},{deliveryPoint:'Other port'},{spec:'Jersey R2'},{chargeScope:'Ex works'},{orderQuantity:'501'}]){
  const out=compare(change);assert.equal(out.matched,false);assert.deepEqual(out.rows.map(r=>r.relative),[null,null]);
 }
});
test('known zero is not unknown; date bounds and MOQ are independent',()=>{
 assert.equal(compare({charges:''}).rows[1].total,null);assert.equal(compare({charges:''}).rows[1].status,'Charges unknown');
 assert.equal(compare({issue:'2026-12-09'}).rows[1].status,'Not yet valid');assert.equal(compare({},'2026-12-10').rows[0].status,'Expired');
 assert.equal(compare({minimum:'501'}).rows[1].status,'Below minimum');
 assert.throws(()=>compare({minimum:'-1'}),/whole number/);assert.throws(()=>compare({validThrough:'2026-02-30'}),/valid date/);
});
test('frozen copies and redacted recipient summary',()=>{
 const memory=new Map(),s={getItem:k=>memory.get(k),setItem:(k,v)=>memory.set(k,v)};
 const input={asOf:'2026-12-08',revision:'R1',quotes:[q,{...q,currency:'USD'}]};
 const n=saveComparison(s,input);assert.equal(n,1);
 assert.throws(()=>saveComparison(s,{...input,revision:'r1'}),/new revision/);
 assert.equal(saveComparison(s,{...input,revision:'R2',quotes:[q,q]}),2);
 assert.equal(openComparison(s,1).result.matched,false);
 assert.doesNotMatch(JSON.stringify(shareRows(openComparison(s,1).result)),/PRIVATE|1\.90|Jersey|EUR|USD/);
});
