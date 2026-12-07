import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkPacking} from './check.mjs';
const row=(size,quantity,cartonId,lineId)=>({style:'Practice tee',colour:'Navy',size,quantity,cartonId,lineId});
const boxes=Array.from({length:7},(_,i)=>({id:'Navy-'+i,label:'07',lengthMm:600,widthMm:400,heightMm:300,grossGrams:i===6?null:11000}));
const order=[row('M',30),row('L',30)];
const packed=[...boxes.slice(0,6).map((_,i)=>row('M',5,'Navy-'+i,'line-'+i)),row('L',30,'Navy-6','line-6')];
const data={order,packed,cartons:boxes,door:{heightMm:400,widthMm:550},payloadGrams:70000,volumeLimitM3:1};
test('seven physical cartons stay 0.504 m³; payload unknown then overweight',()=>{
 const check=checkPacking(data);
 assert.equal(check.volumeM3,.504);assert.equal(check.physicalCount,7);assert.equal(check.missingGross,1);assert.equal(check.payloadState,'Unknown');
 const next=checkPacking({...data,cartons:boxes.map((box,i)=>i===6?{...box,grossGrams:4500}:box)});
 assert.equal(next.knownGrossGrams,70500);assert.equal(next.payloadState,'Over limit');
 assert.equal(checkPacking({...data,door:{...data.door,widthMm:390}}).doorFailures.length,7);
});
test('two SKU lines in the same physical box count once, and equal totals can mismatch',()=>{
 const packed=[row('M',35,'Navy-0','one'),row('L',25,'Navy-0','two')];
 const check=checkPacking({...data,packed,cartons:boxes.slice(0,1)});
 assert.equal(check.physicalCount,1);assert.deepEqual(check.quantities.differences.map(x=>x.difference),[5,-5]);
});
test('same printed code can represent different boxes; duplicate physical IDs block',()=>{
 const cartons=[boxes[0],{...boxes[0],id:'Maroon-0'}], packed=[row('M',30,'Navy-0','one'),row('L',30,'Maroon-0','two')];
 assert.equal(checkPacking({...data,packed,cartons}).physicalCount,2);
 assert.throws(()=>checkPacking({...data,packed,cartons:[cartons[0],{...cartons[1],id:' NAVY-0 '}]}),/Duplicate physical carton/);
 assert.throws(()=>checkPacking({...data,packed:[packed[0],{...packed[1],lineId:'one'}],cartons}),/Duplicate packing line/);
});
test('missing dimensions only block affected measurements and cannot hide definite failure',()=>{
 const w=boxes.map((box,i)=>i===6?{...box,lengthMm:null}:box);
 let c=checkPacking({...data,cartons:w});
 assert.equal(c.volumeM3,null);assert.equal(c.volumeFits,null);assert.equal(c.knownVolumeM3,.432);
 assert.equal(c.doorState,'Upright door sizes pass');
 c=checkPacking({...data,cartons:w,door:{...data.door,widthMm:390}});
 assert.equal(c.doorState,'Does not fit upright');assert.equal(c.doorFailures.length,6);assert.equal(c.doorUnknown.length,1);
 c=checkPacking({...data,cartons:boxes.map(box=>({...box,heightMm:null}))});
 assert.equal(c.doorState,'Door clearance unknown');assert.equal(c.physicalCount,7);
 assert.equal(c.payloadState,'Unknown');
});
