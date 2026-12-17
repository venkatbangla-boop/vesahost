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
    assert.equal(moreGoals[key].length,1);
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
  assert.equal(woven.solve({goalGsm:1e-15,goalWarp:0,goalTex:30,goalCrimp:0}).value,'1 PPI');
});
