import test from 'node:test';import assert from 'node:assert/strict';
import {addVendorEvidence,vendorReview,saveVendorReview,openVendorReview,vendorRows} from './evidence.mjs';
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)}};
const base={vendor:'Practice Vendor',site:'Factory North',category:'Knit tops',kind:'Capacity declaration',at:'2026-12-01',known:'2026-12-01',ref:'PRIVATE-A',pieces:'80000'};
test('same-date conflict appears only once known; certificate cannot cross site',()=>{
 const s=storage();addVendorEvidence(s,base);addVendorEvidence(s,{...base,known:'2026-12-04',pieces:'100000',ref:'PRIVATE-B'});
 addVendorEvidence(s,{...base,site:'Factory South',kind:'Certificate review',issuer:'Demo issuer',expiry:'2026-12-31',result:'Issuer evidence recorded'});
 assert.equal(vendorReview(s,{...base,cutoff:'2026-12-02'}).capacity,'Declared only');
 const tooLate=vendorReview(s,{...base,cutoff:'2026-12-04'});
 assert.equal(tooLate.capacity,'Conflicting declarations');assert.equal(tooLate.certificate,'No certificate for this site and category');
 assert.deepEqual(tooLate.values,[80000,100000]);assert.equal(tooLate.commitment,'Not booked');
 assert.throws(()=>addVendorEvidence(s,{...base,kind:'Capacity review',site:'Other',declaration:'1',result:'Reviewed in practice'}),/exact site/);
});
test('delayed review is not backdated; an old report and export remain scoped',()=>{
 const s=storage();addVendorEvidence(s,base);
 const a=saveVendorReview(s,{...base,cutoff:'2026-12-05'},1);
 addVendorEvidence(s,{...base,kind:'Capacity review',at:'2026-12-03',known:'2026-12-06',declaration:1,result:'Reviewed in practice',ref:'PRIVATE-REVIEW'});
 assert.equal(vendorReview(s,{...base,cutoff:'2026-12-05'}).capacity,'Declared only');
 assert.equal(vendorReview(s,{...base,cutoff:'2026-12-06'}).capacity,'Reviewed in practice');
 const historical=openVendorReview(s,a).snap;assert.equal(historical.capacity,'Declared only');assert.doesNotMatch(JSON.stringify(vendorRows(historical)),/PRIVATE|80000/);
 assert.throws(()=>saveVendorReview(s,{...base,cutoff:'2026-12-05'},1),/Evidence changed/);
});
