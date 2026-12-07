import {test} from 'node:test';
import assert from 'node:assert/strict';
import {vendorReview} from './capability.mjs';
const target={practice:true,legalVendor:'Practice Vendor',site:'North',category:'Knit tops'};
const seed={...target,quantity:80000,unit:'pieces/month',effective:'2026-10-12',recorded:'2026-10-12',source:'Practice declaration',reviewedAt:'2026-10-15'};
const cert={...target,site:'South',validFrom:'2026-10-01',validThrough:'2026-11-01',recorded:'2026-10-12',issuerChecked:true,checkedAt:'2026-10-13'};
const input={target,asOf:'2026-10-20',knownAt:'2026-10-20',declarations:[seed,{...seed,quantity:100000,recorded:'2026-10-16',reviewedAt:null}],certificates:[cert]};
test('same date conflict not ranked, later evidence stays out of historical view',()=>{
 const prior=vendorReview({...input,knownAt:'2026-10-13'});
 assert.deepEqual(prior.declared,[80000]);assert.equal(prior.reviewed,null);
 assert.equal(vendorReview({...input,knownAt:'2026-10-15'}).reviewed,80000);
 const next=vendorReview(input);
 assert.deepEqual(next.declared,[80000,100000]);assert.equal(next.capacity,'Conflicting declarations');assert.equal(next.reviewed,null);
});
test('another site certificate never covers this site or proves booking',()=>{
 assert.equal(vendorReview(input).certificate,'No current document for this site');
 const out=vendorReview({...input,target:{...target,site:'South'}});
 assert.equal(out.certificate,'Practice issuer check recorded');assert.equal(out.booking,'Not booked');assert.equal(out.buyerApproval,'Not recorded');
});
test('future verification or later revocation is separated from historical records',()=>{
 const certified={...cert,site:'North',revokedAt:'2026-10-18',revocationKnownAt:'2026-10-19'};
 assert.equal(vendorReview({...input,certificates:[certified],knownAt:'2026-10-12'}).certificate,'Document on file; issuer not verified');
 assert.equal(vendorReview({...input,certificates:[certified],knownAt:'2026-10-18'}).certificate,'Practice issuer check recorded');
 assert.equal(vendorReview({...input,certificates:[certified]}).certificate,'No current document for this site');
});
