import {test} from 'node:test';
import assert from 'node:assert/strict';
import {saveCartonObservation} from '../inspection/carton-journal.mjs';
import {inspectionContext} from './inspection-context.mjs';
const pack={id:'snap-1',scope:{orderId:'X',revision:'R1',site:'A',sourceCheckId:'x'},packedPieces:2,physicalCartons:2,cartons:[{id:'Navy-07',label:'07'},{id:'Maroon-07',label:'07'}],packed:['Navy-07','Maroon-07'].map(cartonId=>({cartonId,style:'Polo',colour:'Navy',size:'M',quantity:1}))};
const at='2026-12-07T22:00:00Z';
const storage=()=>{const m=new Map();return {getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};};
const observation=carton=>({carton,checked:[1],defective:1,defects:{critical:0,major:1,minor:0},points:0,outside:0,packing:'Not checked'});
test('held observations are excluded regardless of shared printed label and real release stays false',()=>{
 const s=storage();saveCartonObservation(s,pack,observation('Navy-07'),at);
 const o=inspectionContext(s,pack,['navy-07']);
 assert.deepEqual(o,{sequence:1,cartonsOutsideHold:1,cartonsObserved:0,piecesObserved:0,observationsWithFindings:0,excludedHeldObservations:1,buyerDisposition:'Not recorded',inspectionReleased:false});
 assert.equal(inspectionContext(s,pack).observationsWithFindings,1);
 assert.doesNotMatch(JSON.stringify(o),/Navy-07|defective|printed/);
});
test('frozen sequence excludes later observations; replacement snapshot cannot reuse proof',()=>{
 const s=storage();saveCartonObservation(s,pack,observation('Navy-07'),at);
 const first=inspectionContext(s,pack);
 saveCartonObservation(s,pack,observation('Maroon-07'),at);
 assert.equal(inspectionContext(s,pack).cartonsObserved,2);
 assert.deepEqual(inspectionContext(s,pack,[],first.sequence),first);
 assert.throws(()=>inspectionContext(s,{...pack,id:'replacement'},[],first.sequence),/not available/);
 assert.equal(inspectionContext(s,{...pack,id:'replacement'}).cartonsObserved,0);
});
