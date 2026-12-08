import assert from 'node:assert/strict';
import test from 'node:test';
import {checkedCosts,saveCosting,openCosting} from './checked.mjs';
const variant={style:'Polo',colour:'Navy',size:'M'},po={practice:true,sourceCheckId:'check',rows:[{...variant,quantity:1000}]};
const main={amount:'1.20',currency:'USD',unit:'Per piece',scope:'Cut and sew',rateBasis:'Saleable pieces',asOf:'2026-12-07',validThrough:'2026-12-09'};
const initial={variant,revision:'Q1',date:'2026-12-08',costCurrency:'USD',cost:'250',saleable:'950',countRef:'Private count',basePrice:'2.35',feeRate:'6',feeBasis:'final',main,
 alternate:{...main,unit:'Per dozen',amount:'14.40'}};
test('explicit yield and final-price basis',()=>{
 const r=checkedCosts(po,initial);
 assert.equal(r.perOrdered,.25);assert.equal(r.perSaleable,250/950);
 assert.equal(r.fee.price,2.5);assert.equal(r.fee.amount,.15);assert.equal(r.compare.text,'Same rate');
 assert.equal(checkedCosts(po,{...initial,saleable:''}).perSaleable,null);
 assert.equal(checkedCosts(po,{...initial,feeBasis:'base'}).fee.amount,.14);
 assert.throws(()=>checkedCosts(po,{...initial,countRef:''}),/count reference/);
});
test('disallow false comparisons, stale rate and invalid dates',()=>{
 for(const delta of [{currency:'EUR'},{scope:'Sewing only'},{rateBasis:'Processed pieces'},{validThrough:'2026-12-07'}]){
  const r=checkedCosts(po,{...initial,alternate:{...initial.alternate,...delta}});
  assert.match(r.compare.text,/^Not comparable/);assert.equal(r.compare.a,null);
 }
 assert.equal(checkedCosts(po,{...initial,date:'2026-12-10'}).recipient,null);
 assert.throws(()=>checkedCosts(po,{...initial,date:'2026-02-30'}),/valid date/);
 assert.throws(()=>checkedCosts(po,{...initial,variant:{...variant,size:'L'}}),/variant/);
});
test('frozen revision and recipient allowlist',()=>{
 const store=new Map(),storage={getItem:k=>store.get(k),setItem:(k,v)=>store.set(k,v)};
 assert.equal(saveCosting(storage,po,initial),1);
 assert.throws(()=>saveCosting(storage,po,{...initial,revision:'q1',cost:'400'}),/new costing revision/);
 assert.equal(saveCosting(storage,po,{...initial,cost:'400',revision:'Q2'}),2);
 assert.equal(openCosting(storage,po,1).result.perOrdered,.25);
 assert.deepEqual(Object.keys(openCosting(storage,po,1).result.recipient),['revision','variant','ordered','currency','unit','scope','rateBasis','rate','asOf','validThrough']);
 assert.throws(()=>openCosting(storage,{...po,sourceCheckId:'other'},1),/Select a saved/);
});
