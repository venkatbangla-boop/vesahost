import {test} from 'node:test';
import assert from 'node:assert/strict';
import {costing,factoryDraft} from './calculate.mjs';
const input={practice:true,orderCents:25000,ordered:1000,saleable:950,baseCents:235,feeBasisPoints:600,feeBasis:'final'};
test('ordered and saleable denominators stay separate; missing saleable is unknown',()=>{
 const result=costing(input);
 assert.equal(result.perOrdered,.25);assert.equal(result.perSaleable.toFixed(6),'0.263158');
 assert.equal(costing({...input,saleable:null}).perSaleable,null);
});
test('6% of final price versus base creates distinct quantities and cent rounding',()=>{
 const result=costing(input),other=costing({...input,feeBasis:'base'});
 assert.equal(result.privateTotalCents,250);assert.equal(result.privateFeeCents,15);
 assert.equal(other.privateTotalCents,249);assert.equal(other.privateFeeCents,14);
});
test('explicit factory selection omits private terms from result',()=>{
 const privateResult=costing(input);
 const report=factoryDraft({...privateResult,sku:'Practice tee',orderRevision:'R2',quoteCents:235,repayment:'PRIVATE'});
 assert.deepEqual(report,{sku:'Practice tee',orderRevision:'R2',quoteCents:235,currency:'USD',basis:'Per piece',status:'Practice draft quote'});
 assert.throws(()=>costing({...input,saleable:1001}),RangeError);
});
