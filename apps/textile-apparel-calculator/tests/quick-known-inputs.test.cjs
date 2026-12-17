/** Golden cases for additive Quick Desk routes; tests read no account or saved data. */
'use strict';
const assert=require('node:assert/strict');
const test=require('node:test');
const {goals,moreGoals}=require('../workflow-goal-modes.js');

test('every Quick Desk tool keeps its published route and supplies a compact alternative',()=>{
  const checks={fabric:'9,500 pcs',dye:'1,600 g',thread:'8.65 m/pc',cartons:'625 pcs/m³',sewing:'4,800 min',woven:'78 PPI'};
  assert.deepEqual(Object.keys(moreGoals).sort(),Object.keys(goals).sort());
  for(const [key,value] of Object.entries(checks)){
    assert.equal(goals[key].key,'goal');
    assert.ok(moreGoals[key].length>=1);
    const mode=moreGoals[key][0];
    assert.notEqual(mode.key,'goal');
    assert.equal(mode.solve(mode.example,mode.rowSamples).value,value,key);
  }
});

test('known-input guards distinguish actual zero, unavailable input, and independent bases',()=>{
  const [fabric,dye,thread,cartons,sewing,woven]=['fabric','dye','thread','cartons','sewing','woven'].map(key=>moreGoals[key][0]);
  assert.equal(dye.solve({goalBath:800},[{goalDose:0}]).value,'0 g');
  assert.throws(()=>dye.solve({goalBath:800},[{goalDose:''}]),/dose for addition/);
  assert.equal(fabric.solve({},[{goalName:'A',goalStock:0,goalRate:150}]).value,'0 pcs');
  assert.throws(()=>fabric.solve({},[{goalName:'A',goalStock:1,goalRate:150},{goalName:' a ',goalStock:2,goalRate:100}]),/Combine stock lots/);
  assert.equal(thread.solve({},[...thread.rowSamples,{goalName:'Navy · Tex 40',goalSeam:25,goalRepeats:2,goalFactor:4}]).rows.length,2);
  assert.throws(()=>cartons.solve({goalQty:40000,goalCbm:0}),/measured shipment/);
  assert.throws(()=>cartons.solve({goalQty:40000.5,goalCbm:64}),/whole number/);
  assert.ok(cartons.solve(cartons.example).rows.some(row=>row[1]==='1.6 L/pc'));
  assert.throws(()=>sewing.solve({...sewing.example,goalEfficiency:''}),/line efficiency/);
  assert.equal(sewing.solve({...sewing.example,goalEfficiency:100}).value,'3,600 min');
  assert.throws(()=>woven.solve({...woven.example,goalGsm:70}),/Warp alone/);
  assert.equal(woven.solve({goalGsm:1e-15,goalWarp:0,goalTex:30,goalCountUnit:'tex',goalCrimp:0}).value,'1 PPI');
});

const decision=require('../decision-engines.js');

test('woven needs an explicit yarn count unit and normalizes equal Ne/tex inputs',()=>{
  for(const mode of [goals.woven,moreGoals.woven[0]]){
    const {goalCountUnit,...withoutUnit}=mode.example;
    assert.throws(()=>mode.solve(withoutUnit),/Choose tex or Ne/);
    assert.throws(()=>mode.solve({...mode.example,goalCountUnit:'Nm'}),/Choose tex or Ne/);
    const fromTex=mode.solve(mode.example), fromNe=mode.solve({...mode.example,goalTex:590.541247/mode.example.goalTex,goalCountUnit:'ne'});
    assert.deepEqual(fromTex,fromNe);
    assert.equal(goalCountUnit,'tex');
  }
});

test('measured bath stock liquid is independent of dose mass, and oversized stock is not a mix plan',()=>{
  const mode=moreGoals.dye.find(x=>x.key==='dose-bath');
  const partial=mode.solve({goalBath:800},[{goalDose:2},{goalDose:0}]);
  assert.deepEqual(partial.rows.map(row=>row.slice(2)),[['1,600 g','Needs stock strength'],['0 g','0 L']]);
  const known=mode.solve({goalBath:800},[{goalDose:2,goalStockStrength:200},{goalDose:1,goalStockStrength:400}]);
  assert.deepEqual(known.rows.map(row=>row[3]),['8 L','2 L']);
  assert.match(known.note,/10 L/);
  const exceeds=mode.solve({goalBath:800},[{goalDose:2,goalStockStrength:1}]);
  assert.equal(exceeds.value,'1,600 g');
  assert.match(exceeds.note,/exceeds the bath.*do not use/);
  assert.throws(()=>mode.solve({goalBath:800},[{goalDose:2,goalStockStrength:0}]),/stock strength/);
});

test('observed efficiency uses actual work; required efficiency is a separately labelled target',()=>{
  const observed=moreGoals.sewing.find(x=>x.key==='observed-efficiency');
  const v={goalActual:280,goalSmv:12,goalMinutes:4800};
  assert.equal(observed.solve(v).value,'70%');
  assert.equal(observed.solve({...v,goalActual:0}).value,'0%');
  const required=goals.sewing.solve({goalQty:300,goalSmv:12,goalMinutes:4800});
  assert.equal(required.value,'75%');
  assert.notEqual(required.label,observed.solve(v).label);
  assert.match(goals.sewing.solve({goalQty:450,goalSmv:12,goalMinutes:4800}).note,/Above 100%/);
});

test('thread metres from measured use need only a rate and whole order quantity',()=>{
  const mode=moreGoals.thread.find(x=>x.key==='order-from-measured-thread');
  assert.equal(mode.solve({goalRate:3.2,goalQty:5000}).value,'16,000 m');
  assert.throws(()=>mode.solve({goalRate:3.2,goalQty:5000.5}),/whole number/);
});

test('measured carton subtotal excludes partial rows and strict assortment volume excludes residuals',()=>{
  const fit={unit:'cm',length:60,width:40,height:30,qty:100};
  const first=decision.volume([fit,{unit:'cm',length:40,width:'',height:25,qty:10}]);
  assert.equal(first.completeRows,1);
  assert.ok(Math.abs(first.subtotal-7.2)<1e-12);
  assert.equal(first.cbm,null);
  assert.equal(first.cartons,null);
  const second=decision.volume([fit,{unit:'cm',length:40,width:30,height:25,qty:10}]);
  assert.ok(Math.abs(second.cbm-7.5)<1e-12);
  assert.equal(second.completeRows,2);
  const strict=decision.cartons(fit,[{pieces:105,ratio:6},{pieces:180,ratio:12},{pieces:95,ratio:6}]);
  assert.ok(Math.abs(strict.fullCbm-1.08)<1e-12);
  assert.equal(strict.loose,20);
});
