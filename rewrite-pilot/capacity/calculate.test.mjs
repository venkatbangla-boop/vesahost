import {test} from 'node:test';
import assert from 'node:assert/strict';
import {evaluateCapacity,makeProposal} from './calculate.mjs';
const scope={practice:true,factory:'Factory P',site:'North',line:'Line 1',week:'2026-W50',rateVersion:'R1'};
const input={scope,piecesPerDay:10000,workingDays:5,shutdownDays:0,commitments:[],requested:30000};
test('independent proposals do not book or change capacity',()=>{
 const a=evaluateCapacity(input),proposal=makeProposal(a,scope,'a'),b=evaluateCapacity({...input,commitments:[proposal]});
 assert.equal(a.remaining,50000);assert.equal(b.remaining,50000);assert.equal(proposal.booked,false);assert.equal(b.booking,'Not booked');
});
test('a confirmed practice commitment leaves 20,000 and second request is short 10,000',()=>{
 const out=evaluateCapacity({...input,commitments:[{scope,id:'a',state:'Confirmed in practice',quantity:30000}]});
 assert.equal(out.remaining,20000);assert.equal(out.shortfall,10000);
 assert.throws(()=>makeProposal(out,scope,'b'),TypeError);
});
test('other line/week or stale rate is not current capacity evidence, shutdown and unknown rate remain explicit',()=>{
 const entries=[{scope:{...scope,line:'Line 2'},id:'a',state:'Confirmed in practice',quantity:30000},
 {scope:{...scope,rateVersion:'old'},id:'b',state:'Confirmed in practice',quantity:30000}];
 const out=evaluateCapacity({...input,shutdownDays:2,commitments:entries});
 assert.equal(out.capacity,30000);assert.equal(out.committed,null);assert.equal(out.state,'Review existing commitments');
 assert.equal(evaluateCapacity({...input,commitments:entries.slice(0,1)}).committed,0);
 assert.equal(evaluateCapacity({...input,piecesPerDay:null}).state,'Rate needed');
});
