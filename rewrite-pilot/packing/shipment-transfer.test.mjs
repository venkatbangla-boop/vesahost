import {test} from 'node:test';
import assert from 'node:assert/strict';
import {publishPackingTransfer,readPackingTransfer} from './shipment-transfer.mjs';
const basis={orderId:'TRY-PACK',revision:'R1',site:'A',sourceCheckId:'check-a',practice:true,rows:[{style:'Polo',colour:'Navy',size:'M',quantity:20},{style:'Polo',colour:'Navy',size:'L',quantity:30}]};
const at='2026-12-07T21:00:00Z';
const fixture=id=>({
 cartons:[{id,label:'07',lengthMm:600,widthMm:400,heightMm:300,grossGrams:null,privatePrice:'OMIT'}],
 packed:basis.rows.map((r,i)=>({...r,cartonId:id,lineId:'L'+i,notes:'OMIT'})),
 door:{widthMm:550,heightMm:450},payloadGrams:70000,volumeLimitM3:1
});
const map=()=>{const m=new Map();return {m,getItem:k=>m.get(k)??null,setItem:(k,v)=>m.set(k,v)};};
test('replacement physical carton at identical totals invalidates earlier transfer and retains immutable history',()=>{
 const d=map();
 publishPackingTransfer(d,{id:'first',at,basis,current:basis,data:fixture('A')});
 const first=readPackingTransfer(d,{id:'first',current:basis});
 assert.equal(first.packedPieces,50);assert.equal(first.measurementState,'Check loading measurements');assert.equal(first.shipmentReleased,false);
 assert.doesNotMatch(JSON.stringify([...d.m.values()]),/OMIT/);
 publishPackingTransfer(d,{id:'next',at,basis,current:basis,data:fixture('B')});
 assert.throws(()=>readPackingTransfer(d,{id:'first',current:basis}),/no longer current/);
 assert.equal(readPackingTransfer(d,{id:'next',current:basis}).cartons[0].id,'B');
 assert.equal([...d.m.values()].filter(v=>v.includes('"id":"A"')).length,1);
 assert.throws(()=>readPackingTransfer(d,{id:'next',current:{...basis,site:'B'}}),/no longer current/);
});
test('same-total size mismatch cannot be handed off',()=>{
 const d=map(),data=fixture('A');data.packed[0].quantity+=5;data.packed[1].quantity-=5;
 assert.throws(()=>publishPackingTransfer(d,{id:'first',at,basis,current:basis,data}),/Match packing quantities/);
 assert.equal(d.m.size,0);
});
test('both linked apps can use the unchanged checked snapshot without invalidating it',async()=>{
 const {ensurePackingTransfer}=await import('./shipment-transfer.mjs'),d=map();
 const request={id:'first',at,basis,current:basis,data:fixture('A')};
 assert.equal(ensurePackingTransfer(d,request),'first');
 assert.equal(ensurePackingTransfer(d,{...request,id:'second'}),'first');
 const reordered={...fixture('A'),packed:fixture('A').packed.reverse().map((r,i)=>({...r,lineId:'new-input-'+i}))};
 assert.equal(ensurePackingTransfer(d,{...request,id:'second',data:reordered}),'first');
 assert.equal(readPackingTransfer(d,{id:'first',current:basis}).id,'first');
 assert.equal(ensurePackingTransfer(d,{...request,id:'third',data:fixture('B')}),'third');
});
