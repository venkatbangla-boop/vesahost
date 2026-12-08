import test from 'node:test';import assert from 'node:assert/strict';
import {claimReview,claimRows,saveClaim,openClaim} from './checked.mjs';
const po={practice:true,sourceCheckId:'active',orderId:'P1',revision:'R2'},shared={lot:'L1',inspection:'INS2',currency:'USD'};
const agreement={...shared,kind:'Agreement recorded',agreement:'A1',at:'2026-10-16',known:'2026-10-16',amount:'80',reference:'PRIVATE-AGREEMENT'};
const receipt={...agreement,kind:'Receipt on evidence',at:'2026-10-19',known:'2026-10-19',amount:'30',reference:'PRIVATE-RECEIPT'};
const base={...shared,claim:'PRIVATE-CLAIM',issue:'PRIVATE-ALLEGATION',revision:'V1',cutoff:'2026-10-18',exposure:'120',reported:'2026-10-10',known:'2026-10-10',events:[agreement,receipt]};
test('receipts and credits cannot alter earlier report or act on stale scope',()=>{
 assert.equal(claimReview(po,base).remaining,8000);assert.equal(claimReview(po,{...base,cutoff:'2026-10-19'}).remaining,5000);
 assert.equal(claimReview(po,{...base,events:[agreement,{...receipt,kind:'Draft credit'}],cutoff:'2026-10-19'}).remaining,8000);
 assert.equal(claimReview(po,{...base,events:[agreement,{...receipt,inspection:'R1'}],cutoff:'2026-10-19'}).remaining,8000);
 assert.throws(()=>claimReview(po,{...base,cutoff:'2026-10-19',events:[agreement,receipt,receipt]}),/appears twice/);
});
test('withdraw, replace with independently scoped agreement, and keep original frozen',()=>{
 const a=new Map(),s={getItem:k=>a.get(k),setItem:(k,v)=>a.set(k,v)};
 saveClaim(s,po,base);const revoked={...agreement,kind:'Agreement withdrawn',at:'2026-10-20',known:'2026-10-20',reference:'REV'};
 const later={...base,cutoff:'2026-10-21',events:[...base.events,revoked]};
 assert.equal(claimReview(po,later).state,'Agreement withdrawn');assert.equal(claimReview(po,later).remaining,null);
 assert.equal(claimReview(po,{...later,events:[...later.events,{...agreement,agreement:'A2',at:'2026-10-21',known:'2026-10-21',reference:'NEW'}]}).remaining,8000);
 assert.equal(openClaim(s,po,1).result.remaining,8000);
 assert.doesNotMatch(JSON.stringify(claimRows(openClaim(s,po,1).result)),/PRIVATE|USD|8000/);
});
