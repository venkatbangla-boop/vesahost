'use strict';
/** Regresses the material-use routes without modifying the original formula contract. */
const assert = require('node:assert/strict');
const test = require('node:test');
const { goals } = require('../textile-goal-modes');

function solve(id, key, inputs, expected) {
  const mode = goals[id].modes.find(candidate => candidate.key === key);
  assert.ok(mode, key);
  for (const field of mode.fields) {
    if (!Object.hasOwn(inputs, field.key)) { assert.ok(field.optional, field.key); continue; }
    const value = inputs[field.key];
    if (field.options) assert.ok(field.options.some(option => option.value === value), field.key);
    else assert.ok(Number.isFinite(value) && value >= field.min && value <= field.max, field.key);
  }
  const rows = mode.solve(inputs);
  assert.equal(rows.length, expected.length);
  rows.forEach((row, index) => {
    const [value, unit, labelPart] = expected[index];
    assert.ok(Math.abs(row.value-value) <= 1e-10*Math.max(1,Math.abs(value)), JSON.stringify(row));
    assert.equal(row.unit, unit);
    assert.match(row.label, labelPart);
  });
}

test('raw fibre shows completed production stages without assuming downstream yields', () => {
  const key = 'stage-mass-balance', bare = {raw:1000,prep:90}, prepared = [900,'kg',/Prepared/], spun = [720,'kg',/Spun/];
  solve(13,key,bare,[prepared]);
  solve(13,key,{...bare,spin:80},[prepared,spun]);
  solve(13,key,{...bare,spin:80,wind:95},[prepared,spun,[684,'kg',/Finished/],[316,'kg',/Total mass lost/]]);
  solve(13,key,{...bare,spin:100,wind:95},[prepared,[900,'kg',/Spun/],[855,'kg',/Finished/],[145,'kg',/Total mass lost/]]);
  assert.throws(()=>goals[13].modes.find(m=>m.key===key).solve({...bare,wind:95}),/spinning yield before winding/i);
});

test('each dry woven extraction normalizes measured yarn length to just its own GSM contribution', () => {
  solve(17,'warp-yarn-contribution',{area:100,length:30,tex:20},[[60,'g/m²',/Warp contribution only/]]);
  solve(17,'warp-yarn-contribution',{area:200,length:60,tex:20},[[60,'g/m²',/Warp contribution only/]]);
  solve(17,'weft-yarn-contribution',{area:100,length:20,tex:25},[[50,'g/m²',/Weft contribution only/]]);
});

test('running weights honor open versus laid-flat width and never infer an unlabeled roll amount', () => {
  const key = 'roll-linear-weight';
  const fabric = {gsm:180,width:160,widthBasis:'open'};
  const weights = [[.288,'kg/m',/running metre/],[.2633472,'kg/yd',/running yard/]];
  solve(31,key,fabric,weights);
  solve(31,key,{...fabric,width:80,widthBasis:'flat'},weights);
  solve(31,key,{...fabric,basis:'kg'},weights);
  solve(31,key,{...fabric,basis:'m',amount:10},[...weights,[2.88,'kg',/net roll weight/]]);
  solve(31,key,{...fabric,basis:'kg',amount:2.88},[...weights,[10,'m',/running length/]]);
  assert.throws(()=>goals[31].modes.find(m=>m.key===key).solve({...fabric,amount:10}),/select the unit/i);
});

test('liquor basis shows bath volume first and distinguishes missing dose from zero dose', () => {
  const key='bath-and-dose', bath=[320,'L',/Planned bath/], setup={load:40,ratio:8};
  solve(34,key,setup,[bath]);
  solve(34,key,{...setup,dose:2.5},[bath,[800,'g',/to weigh/]]);
  solve(34,key,{...setup,dose:0},[bath,[0,'g',/to weigh/]]);
});

test('stock solution measures only the specified active mass using the known g/L strength', () => {
  const key='stock-volume-from-mass';
  solve(35,key,{mass:50,strength:200},[[250,'mL',/Stock solution/]]);
  solve(35,key,{mass:0,strength:200},[[0,'mL',/Stock solution/]]);
});
