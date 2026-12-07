import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cartonsFor,inspectCheckedCarton} from './checked.mjs';
const packing={id:'test-pack',packedPieces:60,cartons:[{id:'Navy-07',label:'07'},{id:'Maroon-07',label:'07'}],packed:[
 {cartonId:'Navy-07',style:'Polo',colour:'Navy',size:'M',quantity:40},
 {cartonId:'Navy-07',style:'Polo',colour:'Maroon',size:'L',quantity:10},
 {cartonId:'MAROON-07',style:'Polo',colour:'Maroon',size:'L',quantity:10}
]};
const input={carton:'Navy-07',checked:[8,2],defective:2,defects:{critical:0,major:3,minor:1},points:20,outside:3,packing:'Difference recorded'};
test('physical identity survives duplicate printed label and mixed SKU lines',()=>{
 const boxes=cartonsFor(packing);assert.deepEqual(boxes.map(c=>c.label),['07','07']);
 assert.equal(boxes[0].lines.length,2);
 assert.throws(()=>inspectCheckedCarton(packing,input,['navy-07']),/already recorded/);
 const other=inspectCheckedCarton(packing,{...input,carton:'Maroon-07',checked:[10]},['Navy-07']);
 assert.equal(other.carton,'Maroon-07');
});
test('variant scope caps pieces checked; local findings do not release',()=>{
 const out=inspectCheckedCarton(packing,input);assert.equal(out.units,10);assert.equal(out.defective,2);
 assert.equal(out.defectOccurrences.major,3);assert.equal(out.measurements,'Outside practice limit');
 assert.equal(out.sampling,'Sampling plan not verified');assert.equal(out.buyerReleased,false);
 assert.equal(out.shipmentReleased,false);
 assert.throws(()=>inspectCheckedCarton(packing,{...input,checked:[0,11]}),/packed quantity/);
 assert.throws(()=>inspectCheckedCarton(packing,{...input,defective:11}),/cannot exceed/);
 assert.throws(()=>inspectCheckedCarton(packing,{...input,defects:{critical:0,major:1,minor:0}}),/counts agree/);
});
test('saved carton observations persist without duplicating one box or carrying to a replacement snapshot',async()=>{
 const {saveCartonObservation,inspectionHistory}=await import('./carton-journal.mjs');
 const store=new Map(),s={getItem:key=>store.get(key),setItem:(key,value)=>store.set(key,value)};
 const pack={...packing,scope:{orderId:'P1',site:'A',revision:'R1',sourceCheckId:'P1-R1'}},at='2026-12-07T22:00:00Z';
 assert.equal(saveCartonObservation(s,pack,{...input,privateComment:'OMIT'},at).sequence,1);
 assert.doesNotMatch([...store.values()][0],/OMIT/);
 assert.equal(inspectionHistory(s,pack)[0].observation.carton,'Navy-07');
 assert.throws(()=>saveCartonObservation(s,pack,input,at),/already recorded/);
 assert.equal(saveCartonObservation(s,pack,{...input,carton:'Maroon-07',checked:[10]},at).sequence,2);
 assert.deepEqual(inspectionHistory(s,{...pack,id:'new-snapshot'}),[]);
 assert.throws(()=>inspectionHistory(s,{...pack,scope:{...pack.scope,site:'B'}}),/do not match/);
});
