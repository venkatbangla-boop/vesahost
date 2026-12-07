import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compareSuppliers} from './compare.mjs';
const base={id:'A',spec:'Practice jersey',currency:'EUR',unit:'yard',chargeScope:'Landed',unitPrice:19000,unitCharges:0,minimum:100,orderQuantity:500,validThrough:'2026-12-15'};
const quoteB={...base,id:'B',currency:'USD',unitPrice:20000};
const call=(quotes,date='2026-12-07')=>compareSuppliers({practice:true,quotes,asOf:date});
test('unlike currencies or kg versus yard are not ranked',()=>{
 assert.equal(call([base,quoteB]).state,'Not comparable');
 assert.equal(call([base,{...quoteB,currency:'EUR',unit:'kg'}]).rows[1].relative,null);
});
test('known zero and missing charges differ, and expired price is not eligible',()=>{
 assert.equal(call([base,{...quoteB,currency:'EUR',unitCharges:null}]).rows[1].total,null);
 assert.equal(call([base,{...quoteB,currency:'EUR'}],'2026-12-16').rows[0].status,'Expired');
 assert.equal(call([base,{...quoteB,currency:'EUR',minimum:501}]).rows[1].status,'Below minimum');
});
test('on the same basis compare totals and show ties without approving purchase',()=>{
 const out=call([base,{...quoteB,currency:'EUR'}]);
 assert.deepEqual(out.rows.map(row=>row.relative),[0,1000]);
 assert.deepEqual(call([base,{...quoteB,currency:'EUR',unitPrice:19000}]).rows.map(row=>row.relative),[0,0]);
 assert.equal(out.action,'No supplier approval or purchase');
});
