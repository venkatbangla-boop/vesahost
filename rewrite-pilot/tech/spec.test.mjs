import {test} from 'node:test';
import assert from 'node:assert/strict';
import {draftSpec,draftReport} from './spec.mjs';
const scope={practice:true,orderId:'PRACTICE-01',poRevision:'R2',specRevision:'V2',style:'Practice tee'};
const row={point:'Chest width',size:'M',value:52,unit:'cm',tolerance:.5,private:'Exclude this'};
test('draft output includes all 1,500 rows and does not inherit a stale reference',()=>{
 const rows=Array.from({length:1500},(_,i)=>({...row,point:'Practice point '+(i+1)}));
 const spec=draftSpec({scope,rows,reference:{...scope,specRevision:'V1'}}),report=draftReport(spec);
 assert.equal(report.rows.length,1500);assert.equal(report.rows.at(-1)[0],'Practice point 1500');
 assert.equal(report.reference,'Earlier or different reference');assert.equal(report.status,'Practice draft');assert.equal(report.release,'Not authorised');
 assert.equal(JSON.stringify(report).includes('Exclude this'),false);
});
test('current reference is separate from approval and editing does not mutate the old draft',()=>{
 const rows=[{...row}], old=draftSpec({scope,rows,reference:scope});
 rows[0].value=53;const next=draftSpec({scope:{...scope,specRevision:'V3'},rows,reference:scope});
 assert.equal(old.measurements[0].value,52);assert.equal(next.measurements[0].value,53);
 assert.equal(old.reference,'Matching reference only');assert.equal(next.reference,'Earlier or different reference');
});
test('invalid or duplicate measurements never silently collapse',()=>{
 assert.throws(()=>draftSpec({scope,rows:[row,row]}),TypeError);
 assert.throws(()=>draftSpec({scope,rows:[{...row,tolerance:-1}]}),TypeError);
});
