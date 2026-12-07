import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reviewLots} from './lots.mjs';
const r=(colour,quantity)=>({style:'Polo',colour,size:'M',quantity});
const at='2026-12-07T12:00:00Z';
const scope={orderId:'TRY-02',revision:'R2',site:'Practice site',sourceCheckId:'check-a',practice:true};
const basis={...scope,rows:[r('Black',801),r('Navy',200)]};
const criteria=Object.fromEntries(['sample','materials','measurements','safety'].map(k=>[k,'Passed in practice']));
const lot=(id,colour,quantity,options={})=>({id,rows:[r(colour,quantity)],meeting:{scope,lot:id,rows:[r(colour,quantity)],criteria,recorded:'Conditional GO',condition:{by:'Practice reviewer',reason:'Exact lot scope',limit:800,expires:'2026-12-08T12:00:00Z'},...options}});
const run=(...lots)=>reviewLots({basis,active:basis,lots,at});
test('800 may show conditional practice readiness; 801 holds without borrowing authority',()=>{
 assert.equal(run(lot('BLACK','Black',800)).lots[0].readiness,'Conditional in practice');
 assert.equal(run(lot('BLACK','Black',799)).lots[0].readiness,'Conditional in practice');
 assert.equal(run(lot('BLACK','Black',801)).lots[0].readiness,'HOLD');
 assert.equal(run(lot('BLACK','Black',800)).productionAuthorised,0);
});
test('independent Black and Navy status; a scope mismatch never inherits GO',()=>{
 const x=run(lot('BLACK','Black',800),lot('NAVY','Navy',200,{recorded:'GO',criteria:{...criteria,sample:'Failed in practice'}}));
 assert.deepEqual(x.lots.map(l=>[l.lot,l.readiness,l.release]),[['BLACK','Conditional in practice','Not authorised'],['NAVY','HOLD','Not authorised']]);
 assert.deepEqual(x.unallocated,[r('Black',1)]);
 assert.equal(run(lot('BLACK','Black',800,{scope:{...scope,revision:'R1'},recorded:'GO'})).lots[0].readiness,'HOLD');
 assert.equal(run(lot('BLACK','Black',800,{lot:'NAVY',recorded:'GO'})).lots[0].readiness,'HOLD');
});
test('allocations cannot double-count an exact SKU or use an unlisted lot scope',()=>{
 assert.throws(()=>run(lot('BLACK-01','Black',600),lot('BLACK-02','Black',300)),/exceed/);
 assert.throws(()=>run(lot('BLACK','Black',10),lot('BLACK','Navy',20)),/unique/);
 assert.throws(()=>run(lot('WHITE','White',100)),/outside/);
});
