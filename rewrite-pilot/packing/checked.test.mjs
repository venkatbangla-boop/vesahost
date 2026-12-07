import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkCheckedPacking} from './checked.mjs';
const basis={orderId:'TRY-02',revision:'R2',site:'Site A',sourceCheckId:'check-a',practice:true,rows:[{style:'Polo',colour:'Navy',size:'M',quantity:40},{style:'Polo',colour:'Maroon',size:'L',quantity:20}]};
const cartons=[{id:'navy-07',label:'07',lengthMm:600,widthMm:400,heightMm:300,grossGrams:9000},{id:'maroon-07',label:'07',lengthMm:600,widthMm:400,heightMm:300,grossGrams:10000}];
const packed=[{...basis.rows[0],cartonId:'navy-07',lineId:'a'},{...basis.rows[1],quantity:10,cartonId:'navy-07',lineId:'b'},{...basis.rows[1],quantity:10,cartonId:'maroon-07',lineId:'c'}];
const fixture={basis,current:basis,cartons,packed,door:{widthMm:450,heightMm:450},payloadGrams:70000,volumeLimitM3:1};
test('actual checked variants compare without conflating box label and local checks grant no release',()=>{
 const c=checkCheckedPacking(fixture);
 assert.equal(c.result.physicalCount,2);assert.equal(c.quantitiesMatch,true);assert.equal(c.loadingChecksClear,true);
 assert.equal(c.inspectionReleased,false);assert.equal(c.shipmentReleased,false);
 const x=checkCheckedPacking({...fixture,packed:packed.map((r,i)=>({...r,quantity:r.quantity+(i===0?5:i===1?-5:0)}))});
 assert.equal(x.quantitiesMatch,false);
 assert.equal(x.loadingChecksClear,true);
});
test('an old revision or same revision at a replacement site cannot inherit checked quantities',()=>{
 for(const key of ['site','revision','sourceCheckId'])assert.throws(()=>checkCheckedPacking({...fixture,current:{...basis,[key]:'different'}}),/earlier checked PO/);
 assert.throws(()=>checkCheckedPacking({...fixture,current:{...basis,rows:basis.rows.map(r=>({...r,quantity:r.quantity+1}))}}),/earlier checked PO/);
});
