import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compareTransfer,addTransferObservation} from './transfer.mjs';
const scope={practice:true,orderId:'P1',revision:'R2',site:'Practice',lot:'Lot A',transferId:'T1'};
const sender={...scope,stage:'Cutting',opening:0,received:15,sent:15,rejects:0,held:0};
const receiver={...scope,stage:'Sewing',opening:0,received:20,sent:20,rejects:0,held:0};
const event={id:'one',source:'Practice shift report',sender,receiver};
test('two individually balanced stages can differ by five in a transfer',()=>{
 const out=compareTransfer({scope,sender,receiver});
 assert.equal(out.difference,5);assert.equal(out.cuttingClosing,0);assert.equal(out.sewingClosing,0);assert.equal(out.state,'Review transfer difference');
});
test('record corrections separately, ignore identical replay, reject conflicting duplicate',()=>{
 const history=addTransferObservation({scope,previous:[],event});
 const correction={id:'two',source:'Practice count correction',sender,receiver:{...receiver,received:15,sent:15}};
 const next=addTransferObservation({scope,previous:history,event:correction});
 assert.equal(addTransferObservation({scope,previous:next,event:correction}),next);
 assert.throws(()=>addTransferObservation({scope,previous:next,event:{...correction,source:'Different source'}}),TypeError);
 assert.equal(next[0].receiver.received,20);assert.equal(next[1].receiver.received,15);
 assert.match(compareTransfer({scope,sender:next[1].sender,receiver:next[1].receiver}).authority,/No production/);
});
test('mismatched current scope and negative stage stock never reconcile',()=>{
 assert.equal(compareTransfer({scope,sender,receiver:{...receiver,revision:'R1'}}).state,'Needs matching reference');
 assert.throws(()=>compareTransfer({scope,sender,receiver:{...receiver,sent:21}}),RangeError);
});
