import {test} from 'node:test';
import assert from 'node:assert/strict';
import {validCheckDigit,reviewArtwork} from './review.mjs';
const scope={practice:true,buyer:'Practice buyer',orderId:'P1',poRevision:'R2',style:'Tee',colour:'Navy',size:'M',artworkRevision:'V2'};
const code='0200000000011',now='2026-12-07T09:00:00Z';
const proof={scope,code,at:now,source:'Practice register',action:'Recorded'};
const input={scope,code,assigned:[proof],scans:[],decisions:[],asOf:'2026-12-07T10:00:00Z'};
test('valid check digit alone is not ownership, scan or authority',()=>{
 assert.equal(validCheckDigit(code),true);assert.equal(validCheckDigit('0200000000012'),false);
 const out=reviewArtwork(input);
 assert.equal(out.assignment,'Recorded in practice');assert.equal(out.sampleScan,'Not recorded for this revision');
 assert.equal(out.printRelease,'Not authorised');
});
test('previous version or wrong size cannot satisfy current artwork',()=>{
 assert.equal(reviewArtwork({...input,decisions:[{...proof,scope:{...scope,artworkRevision:'V1'}}]}).artwork,'Not recorded for this revision');
 assert.equal(reviewArtwork({...input,scans:[{...proof,scope:{...scope,size:'L'}}]}).sampleScan,'Not recorded for this revision');
});
test('later revocation wins over replayed old record and tied conflict stays in review',()=>{
 const revoked={...proof,action:'Revoked',at:'2026-12-07T09:30:00Z'};
 assert.equal(reviewArtwork({...input,decisions:[revoked,proof]}).artwork,'Revoked');
 assert.equal(reviewArtwork({...input,decisions:[proof,{...revoked,at:now}]}).artwork,'Conflicting evidence');
});
