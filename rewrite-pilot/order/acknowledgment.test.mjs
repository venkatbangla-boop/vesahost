import {test} from 'node:test';
import assert from 'node:assert/strict';
import {freezeCheck} from './snapshot.mjs';
import {recordAcknowledgment,assessAcknowledgment} from './acknowledgment.mjs';
const row=(size,quantity)=>({style:'Polo',colour:'Navy',size,quantity});
const scope={practice:true,orderId:'PRACTICE-PO',revision:'R2',site:'Site A',sourceCheckId:'check2'};
const rows=[row('M',800),row('L',200)];
const copy=freezeCheck({...scope,rows},rows,{id:'check2',checkedAt:'2026-12-07T09:00Z'});
const evidence={scope,actor:'Practice factory',source:'Sample confirmation',at:'2026-12-07T10:00Z',knownAt:'2026-12-07T11:00Z',lines:[row('M',800)]};
test('800 is a partial reference and 801 over the same variant is refused',()=>{
 const saved=recordAcknowledgment(copy,evidence);
 const view=assessAcknowledgment(copy,saved,'2026-12-07T11:00Z');
 assert.equal(view.state,'Partial scope recorded · practice only');
 assert.deepEqual(view.rows.map(r=>[r.size,r.covered]),[['M',800],['L',0]]);
 assert.equal(view.productionAuthorized,false);
 assert.equal(view.externalVerified,false);
 assert.throws(()=>recordAcknowledgment(copy,{...evidence,lines:[row('M',801)]}),/outside/);
});
test('matching record at later cutoff remains unverified even for full scope',()=>{
 const saved=recordAcknowledgment(copy,{...evidence,lines:rows});
 assert.equal(assessAcknowledgment(copy,saved,'2026-12-07T10:59Z').state,'Not recorded at review time');
 assert.equal(assessAcknowledgment(copy,saved,'2026-12-07T11:00Z').state,'Full scope recorded · practice only');
 assert.equal(assessAcknowledgment(copy,saved,'2026-12-07T12:00Z').externalVerified,false);
});
test('another revision, site, check, duplicate row or equal-total wrong split is never silently accepted',()=>{
 for(const changes of [{revision:'R1'},{site:'Site B'},{sourceCheckId:'another'}]){
  assert.throws(()=>recordAcknowledgment(copy,{...evidence,scope:{...scope,...changes}}),/does not match/);
 }
 for(const lines of [[row('M',400),row('M',400)],[row('M',799),row('L',201)]]){
  assert.throws(()=>recordAcknowledgment(copy,{...evidence,lines}),/outside/);
 }
 const changed=freezeCheck({...scope,revision:'R3',rows},rows,{id:'check3',checkedAt:'2026-12-07T09:00Z'});
 assert.equal(assessAcknowledgment(changed,recordAcknowledgment(copy,evidence),'2026-12-07T11:00Z').state,'Out of date or different scope');
});
