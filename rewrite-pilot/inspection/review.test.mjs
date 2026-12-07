import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkSampling,practiceInspection} from './review.mjs';
test('unverified inputs including former matching cells contain no numerical plan',()=>{
 for(const input of [{lot:50,level:'I',major:2.5,minor:2.5},{lot:70,level:'II',major:2.5,minor:4},{lot:10000,level:'I',major:2.5,minor:4}]){
  assert.deepEqual(checkSampling(input),{state:'Needs review',message:'Sampling plan not verified'});
 }
 assert.throws(()=>checkSampling({lot:0,level:'I',major:2.5,minor:4}),TypeError);
});
const sample={cartons:[{id:'Navy-07',label:'07'},{id:'Maroon-07',label:'07'}],units:10,defects:{critical:0,major:11,minor:2},points:20,outside:2,packing:'Difference recorded'};
test('measurement counts points, occurrences can exceed pieces, and physical carton IDs matter',()=>{
 const result=practiceInspection(sample);assert.equal(result.cartonCount,2);assert.equal(result.measurements,'Within practice limit');
 assert.equal(result.defectOccurrences.major,11);assert.equal(result.units,10);
 assert.throws(()=>practiceInspection({...sample,cartons:[sample.cartons[0],{id:' NAVY-07 '}]}),TypeError);
 assert.throws(()=>practiceInspection({...sample,cartons:[{...sample.cartons[0],openedBefore:true}]}),TypeError);
});
test('measurement failure and packing discrepancy stay separate; nothing grants release',()=>{
 const result=practiceInspection({...sample,outside:3,defects:{critical:0,major:0,minor:0}});
 assert.equal(result.measurements,'Outside practice limit');assert.equal(result.packing,'Difference recorded');
 assert.match(result.workmanship,/No verified/);assert.match(result.disposition,/Not authorised/);
 assert.throws(()=>practiceInspection({...sample,outside:21}),TypeError);
});
