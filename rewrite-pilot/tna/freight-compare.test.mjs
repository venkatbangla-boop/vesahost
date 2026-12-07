import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compareOrderFreight,saveFreightCopy,freightCopies} from './freight-compare.mjs';
const input={quantity:10000,firstPieces:9200,firstDate:'2027-02-01',restDate:'2027-02-07',waitDate:'2027-02-05',firstCost:'650',restCost:'450.00',waitCost:'400'};
test('same checked quantity, USD cost, and separate first/last date benefits without authority',()=>{
 const {split,wait,splitExtra,firstDays,finalDays}=compareOrderFreight(input);
 assert.deepEqual([split.incrementalCents,wait.incrementalCents,splitExtra,firstDays,finalDays],[110000,40000,70000,4,2]);
 assert.equal(split.readiness,'Needs review');assert.equal(wait.booked,false);
});
test('unknown or non-USD cost, invalid quantity and chronology do not produce options',()=>{
 for(const firstCost of ['', '650 EUR', '0.001','-5'])assert.throws(()=>compareOrderFreight({...input,firstCost}),/extra cost/);
 assert.equal(compareOrderFreight({...input,firstCost:'0'}).split.incrementalCents,45000);
 assert.throws(()=>compareOrderFreight({...input,quantity:9000}),/smaller/);
 assert.throws(()=>compareOrderFreight({...input,restDate:'2027-01-31'}),/later/);
 assert.throws(()=>compareOrderFreight({...input,waitDate:'2027-02-30'}));
});
test('latest reviewed day gates dates; saved estimate never crosses site or checked order revision',()=>{
 const plan={finish:'2027-01-31',basis:{orderId:'TRY-02',revision:'R2',site:'A',sourceCheckId:'manual-a',practice:true,rows:[{quantity:10000}]}};
 const data=new Map(), storage={getItem:k=>data.get(k)??null,setItem:(k,v)=>data.set(k,v)};
 assert.throws(()=>saveFreightCopy(storage,plan,input,'2027-02-02'),/latest review date/);
 saveFreightCopy(storage,plan,input,'2027-02-01');
 saveFreightCopy(storage,plan,{...input,waitCost:'444'},'2027-02-01');
 assert.deepEqual(freightCopies(storage,plan).map(c=>c.values.waitCost),['400','444']);
 assert.deepEqual(freightCopies(storage,{...plan,basis:{...plan.basis,site:'B'}}),[]);
 assert.deepEqual(freightCopies(storage,{...plan,basis:{...plan.basis,revision:'R3',sourceCheckId:'manual-r3'}}),[]);
});
