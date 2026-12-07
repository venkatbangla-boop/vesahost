import {test} from 'node:test';
import assert from 'node:assert/strict';
import {paymentPosition} from './balance.mjs';
const obligation={practice:true,lcId:'Practice LC',revision:'R2',invoice:'INV-2',currency:'USD',faceCents:500000,bankDue:'2026-10-10',calculatedDue:'2026-10-10'};
const credit={id:'credit',kind:'Final credit',scope:obligation,amountCents:120000,effective:'2026-10-15',known:'2026-10-16',reviewed:true,source:'Practice receipt'};
const input={obligation,events:[credit],asOf:'2026-10-20',knownAt:'2026-10-20'};
test('later settlement does not appear in an earlier report or before recorded date',()=>{
 assert.equal(paymentPosition({...input,asOf:'2026-10-12'}).open,500000);
 assert.equal(paymentPosition({...input,knownAt:'2026-10-15'}).open,500000);
 assert.equal(paymentPosition(input).open,380000);
});
test('advice, fees and currency mismatch do not settle balance',()=>{
 const p=paymentPosition({...input,events:[{...credit,id:'advice',kind:'Bank advice'},{...credit,id:'wrong',scope:{...obligation,currency:'EUR'}},{...credit,id:'fee',kind:'Fee',amountCents:3000}]});
 assert.equal(p.advice,120000);assert.equal(p.fees,3000);assert.equal(p.unmatched,1);assert.equal(p.open,500000);
});
test('conflicting dates stay unresolved and duplicate receipt is blocked',()=>{
 assert.equal(paymentPosition({...input,obligation:{...obligation,calculatedDue:'2026-10-11'}}).dueState,'Due dates disagree');
 assert.throws(()=>paymentPosition({...input,events:[credit,credit]}),TypeError);
});
