import {test} from 'node:test';
import {packingCopies,savePackingCopy,openPackingCopy} from './checked-copies.mjs';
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
test('browser copies retain distinct physical cartons/mixed sizes, replay checks, no metadata leakage',()=>{
 const d=new Map(),storage={getItem:k=>d.get(k)??null,setItem:(k,v)=>d.set(k,v)};
 const at='2026-12-07T21:00:00Z';
 savePackingCopy(storage,basis,basis,{...fixture,cartons:cartons.map(c=>({...c,price:'PRIVATE'}))},at);
 savePackingCopy(storage,basis,basis,{...fixture,cartons:cartons.map(c=>({...c,grossGrams:null}))},at);
 const first=openPackingCopy(storage,basis,basis,0),second=openPackingCopy(storage,basis,basis,1);
 assert.equal(first.packed.length,3);assert.equal(first.cartons[0].grossGrams,9000);assert.equal(second.cartons[0].grossGrams,null);
 assert.doesNotMatch(JSON.stringify([...d.values()]),/PRIVATE/);
 assert.equal(checkCheckedPacking({basis,current:basis,...second}).result.payloadState,'Unknown');
 const next={...basis,sourceCheckId:'later'};
 assert.deepEqual(packingCopies(storage,next,next),[]);
 assert.throws(()=>openPackingCopy(storage,basis,next,0),/current checked PO/);
});
