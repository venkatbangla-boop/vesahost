/** Exercise additive known-input routes with baseline round trips and failure boundaries. */
'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {goals}=require('../apparel-goal-modes.js');
const formulas=new Map(require('../apparel-formulas.js').map(def=>[def.id,def]));
const mode=(id,key)=>goals[id].modes.find(route=>route.key===key);
const solve=(id,key,inputs)=>mode(id,key).solve(inputs);
const check=(actual,expected)=>assert.ok(Math.abs(actual-expected)<1e-9,actual+' != '+expected);

test('lay marker budget: only stock, fixed whole plies and explicit allowance; known-zero allowance works',()=>{
  const response=solve(55,'marker-length-from-stock',{stock:102,plies:20,allow:.1});
  assert.deepEqual(response.map(x=>x.value),[5,2]);
  check(formulas.get(55).calculate({length:response[0].value,ends:.08,splice:.02,plies:20}).value,102);
  check(solve(55,'marker-length-from-stock',{stock:100,plies:20,allow:0})[0].value,5);
  for(const stock of [2,1.99])assert.throws(()=>solve(55,'marker-length-from-stock',{stock,plies:20,allow:.1}),/no positive marker/);
});

test('measured thread consumption calibrates factor before any waste allowance',()=>{
  const route=mode(57,'factor-from-sample');
  assert.deepEqual(route.fields.map(f=>f.key),['seam','thread']);
  assert.ok(route.fields.every(f=>f.min>0));
  const factor=route.solve({seam:4,thread:10})[0].value;
  check(factor,2.5);
  check(formulas.get(57).calculate({stitch:'other',length:4,factor,extra:10}).value,11);
});

test('embroidery deadline: round batches and speed up; insufficient time is rejected',()=>{
  const input={pieces:21,heads:10,stitches:6000,available:36,handling:2};
  const run=available=>solve(63,'speed-for-deadline',{...input,available}).map(x=>x.value);
  assert.deepEqual(run(36),[600,3,30]);
  assert.equal(run(35.99)[0],601);
  assert.equal(run(36.01)[0],600);
  assert.throws(()=>run(6),/leave time for stitching/);
  const actual=formulas.get(63).calculate({pcs:21,heads:10,stitches:6000,spm:600,handling:2}).value;
  check(actual,36);
});

test('time-study allowance changes with its explicit denominator; zero fits, negative does not',()=>{
  const v={observed:10,rating:90,standard:10,basis:'basic'};
  const basic=solve(65,'allowance-from-study',v).map(r=>r.value);
  const standard=solve(65,'allowance-from-study',{...v,basis:'standard'}).map(r=>r.value);
  check(basic[0],100/9);
  assert.deepEqual(standard,[10,9]);
  check(formulas.get(65).calculate({observed:10,rating:90,allow:basic[0],basis:'basic'})[1].value,10);
  check(formulas.get(65).calculate({observed:10,rating:90,allow:standard[0],basis:'standard'})[1].value,10);
  check(solve(65,'allowance-from-study',{...v,standard:9})[0].value,0);
  assert.throws(()=>solve(65,'allowance-from-study',{...v,standard:8.99}),/below basic time/);
});

test('required efficiency uses total operator minutes and visibly flags >100%',()=>{
  const v={minutes:4800,pieces:300,smv:12};
  const result=solve(67,'efficiency-for-target',v);
  assert.deepEqual(result.map(r=>r.value),[75,3600]);
  check(formulas.get(67).calculate({minutes:v.minutes,smv:v.smv,eff:result[0].value}).value,300);
  assert.doesNotMatch(solve(67,'efficiency-for-target',{...v,pieces:400})[0].label,/review/);
  const over=solve(67,'efficiency-for-target',{...v,pieces:440})[0];
  check(over.value,110);
  assert.match(over.label,/above 100%/);
});

test('defective rate does not ask for or infer total defect count',()=>{
  const route=mode(73,'rate-from-affected');
  assert.deepEqual(route.fields.map(f=>f.key),['inspected','affected']);
  for(const [count,percent] of [[0,0],[7,7],[100,100]]){
    check(route.solve({inspected:100,affected:count})[0].value,percent);
  }
  assert.throws(()=>route.solve({inspected:100,affected:101}),/cannot exceed/);
});

test('sigma for positive Cpk uses nearer spec distance; centered, off-center and infeasible means',()=>{
  const v={low:48,high:52,mean:50.5,target:1};
  const output=solve(76,'sigma-for-cpk',v);
  assert.deepEqual(output.map(r=>r.value),[.5,1.5]);
  check(formulas.get(76).calculate({...v,sigma:output[0].value})[1].value,v.target);
  check(solve(76,'sigma-for-cpk',{...v,mean:50})[0].value,2/3);
  check(solve(76,'sigma-for-cpk',{...v,mean:49.5})[0].value,.5);
  for(const mean of [48,47.9,52,52.1])assert.throws(()=>solve(76,'sigma-for-cpk',{...v,mean}),/at or outside/);
  assert.throws(()=>solve(76,'sigma-for-cpk',{...v,high:48}),/exceed lower/);
});
