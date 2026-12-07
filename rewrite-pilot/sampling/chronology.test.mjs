import {test} from 'node:test';
import assert from 'node:assert/strict';
import {evaluateSample} from './chronology.mjs';
const active={practice:true,buyer:'Practice buyer',orderId:'P1',revision:'R2',sampleId:'PP-1',sampleRevision:'V2',sampleType:'PP'};
const event=(id,kind,effective,recorded=effective,scope=active)=>({id,kind,effective,recorded,scope,source:'Practice sample report'});
const received=event('a','Receipt','2026-10-13'), approved=event('b','Recorded approval','2026-10-15','2026-10-16');
const input={active,events:[received,approved],asOf:'2026-10-17',knownAt:'2026-10-17'};
test('old cutoff and knowledge date exclude later approval independently',()=>{
 assert.equal(evaluateSample({...input,asOf:'2026-10-14'}).outcome,'Decision pending');
 assert.equal(evaluateSample({...input,knownAt:'2026-10-15'}).outcome,'Decision pending');
 assert.equal(evaluateSample(input).outcome,'Approval recorded in practice');
});
test('pre-receipt approval is blocked and same-day ordering is not inferred',()=>{
 assert.throws(()=>evaluateSample({...input,events:[received,event('b','Recorded approval','2026-10-12')]}),/before receipt/);
 assert.equal(evaluateSample({...input,events:[received,event('b','Recorded approval','2026-10-13')]}).outcome,'Needs review');
});
test('other revisions and later revocation cannot imply permission',()=>{
 const foreign={...approved,scope:{...active,sampleRevision:'V1'}};
 assert.equal(evaluateSample({...input,events:[received,foreign]}).outcome,'Decision pending');
 const out=evaluateSample({...input,events:[received,approved,event('c','Revoked','2026-10-17')]});
 assert.equal(out.outcome,'Approval revoked');assert.equal(out.productionRelease,'Not authorised');
});
