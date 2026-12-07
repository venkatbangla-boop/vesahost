import {test} from 'node:test';
import assert from 'node:assert/strict';
import {reviewTechPack,maxSpecRows} from './checked.mjs';
const variant={style:'Polo',colour:'Navy',size:'M'};
const po={practice:true,orderId:'PO1',revision:'R1',site:'North',sourceCheckId:'checked-R1',rows:[{...variant,quantity:60}]};
const sample={variant,spec:'TECH-V1',date:'2026-12-07',state:'Reviewed in practice',reference:'PRIVATE-AUTH',measurements:[{point:'Chest',unit:'cm',target:'51.2',lower:'0.5',upper:'0.5'}],materials:[{name:'Cotton pique',unit:'kg',quantity:'30'}],workmanship:['Use a flat seam.']};
test('missing tolerance is not zero; reviewed local check does not grant release',()=>{
 const valid=reviewTechPack(po,sample);
 assert.equal(valid.state,'Reviewed in practice');assert.equal(valid.measurements[0].target,51.2);assert.equal(valid.productionReleased,false);
 assert.doesNotMatch(JSON.stringify(valid),/PRIVATE-AUTH/);
 const incomplete=reviewTechPack(po,{...sample,measurements:[{...sample.measurements[0],lower:''}]});
 assert.equal(incomplete.state,'Incomplete draft');assert.equal(incomplete.measurements[0].lower,null);
});
test('maximum-size spec keeps all measurement rows and blocks rather than truncating',()=>{
 const measurements=Array.from({length:maxSpecRows},(_,i)=>({point:'Point '+(i+1),unit:'mm',target:'20',lower:'1',upper:'1'}));
 const valid=reviewTechPack(po,{...sample,measurements});
 assert.equal(valid.measurements.length,1500);assert.equal(valid.measurements.at(-1).point,'Point 1500');
 assert.throws(()=>reviewTechPack(po,{...sample,measurements:[...measurements,{...measurements[0],point:'Overflow'}]}),/1,500/);
});
test('variant identity and units are explicit; similar names and fractional pieces cannot pass',()=>{
 assert.throws(()=>reviewTechPack(po,{...sample,variant:{...variant,size:'L'}}),/exact style/);
 assert.throws(()=>reviewTechPack(po,{...sample,measurements:[...sample.measurements,{point:' chest ',unit:'in',target:'20',lower:'1',upper:'1'}]}),/twice/);
 assert.throws(()=>reviewTechPack(po,{...sample,materials:[{name:'Buttons',unit:'pcs',quantity:'30.5'}]}),/pieces must be whole/);
});
test('freezing preserves old revisions and rejects a same-name replacement or wrong scope',async()=>{
 const {freezeTechPack,openTechPack}=await import('./checked-copies.mjs');
 const store=new Map(),s={getItem:key=>store.get(key),setItem:(k,v)=>store.set(k,v)},at='2026-12-07T23:45:00Z';
 assert.equal(freezeTechPack(s,po,sample,at),1);
 assert.throws(()=>freezeTechPack(s,po,{...sample,spec:'tech-v1'},at),/new specification revision/);
 assert.equal(freezeTechPack(s,po,{...sample,spec:'TECH-V2',measurements:[{...sample.measurements[0],target:'55'}]},at),2);
 assert.equal(openTechPack(s,po,1).result.measurements[0].target,51.2);
 assert.equal(openTechPack(s,po,2).result.measurements[0].target,55);
 assert.throws(()=>openTechPack(s,{...po,site:'Another'},1),/do not match/);
});
