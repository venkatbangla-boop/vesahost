/**
 * Independent Node proof for the calculator registry and formula results.
 * This suite drives public engine entry points only, with synthetic values.
 * It does not persist, send or modify records. Run with node --test.
 */
'use strict';

const assert = require('node:assert/strict');
const {test} = require('node:test');
const VesaFormulaEngine = require('../formula-engine.js');
const textile = require('../textile-formulas.js');
const apparel = require('../apparel-formulas.js');

const engine = new VesaFormulaEngine([...textile, ...apparel]);

/**
 * Owns the independent contract fixtures and numeric checks. Registry samples
 * exercise every registered calculation; independent examples catch correlated
 * mistakes between an engine and its own catalogue sample. Inputs are copied.
 */
class FormulaProof {
  /** Compare numeric outputs at the supplied absolute tolerance or FP scale. */
  static close(actual, expected, label, tolerance = 0.0051) {
    assert.ok(Number.isFinite(actual), `${label}: failed to produce a finite output`);
    assert.ok(Number.isFinite(expected), `${label}: fixture must be finite`);
    assert.ok(
      Math.abs(actual - expected) <= Math.max(tolerance, Math.abs(expected) * 1e-10),
      `${label}: expected ${expected}, got ${actual}`
    );
  }

  /** Exercise the public evaluator with readonly inputs and inspect each row. */
  static example(definition, inputs, expected, tolerance) {
    const original = {...inputs};
    const input = Object.freeze({...inputs});
    const output = engine.evaluate(definition.id, input);
    assert.deepEqual(input, original, `#${definition.id}: input changed`);
    const numbers = Array.isArray(expected) ? expected : [expected];
    assert.ok(Array.isArray(output), 'engine must expose a result list');
    assert.equal(output.length, numbers.length, `#${definition.id}: result count differs`);
    numbers.forEach((value, i) => {
      const row = output[i];
      assert.equal(typeof row.label, 'string');
      assert.equal(typeof row.unit, 'string');
      FormulaProof.close(row.value, value, `#${definition.id} ${row.label}`, tolerance);
    });
    return output;
  }

  /** Confirm labels, controls and example input shape for one registry entry. */
  static schema(definition) {
    const {id, title, group, mode, description, formula, fields, source, sample} = definition;
    assert.ok(Number.isInteger(id));
    for (const value of [title, group, description, formula]) assert.ok(typeof value === 'string' && value.trim());
    assert.ok(mode === 'quick' || mode === 'advanced');
    if (source !== undefined) assert.equal(new URL(source).protocol, 'https:');
    assert.ok(Array.isArray(fields) && fields.length > 0);
    const keys = fields.map(field => field.key);
    assert.deepEqual([...new Set(keys)], keys, `#${id} field keys not unique`);
    const active = fields.filter(field => !field.visibleWhen ||
      sample.inputs[field.visibleWhen.key] === field.visibleWhen.value);
    const exampleKeys = Object.keys(sample.inputs);
    assert.ok(exampleKeys.every(key => keys.includes(key)), `#${id}: sample has an unknown field`);
    assert.ok(active.every(field => Object.hasOwn(sample.inputs, field.key)), `#${id}: sample is missing an active field`);
    for (const field of fields) {
      assert.match(field.key, /^[A-Za-z][A-Za-z0-9_-]*$/);
      assert.ok(typeof field.label === 'string' && field.label.trim());
      if (field.visibleWhen) {
        assert.ok(keys.includes(field.visibleWhen.key), 'dependency must be an authored field');
        if (!active.includes(field)) continue;
      }
      if (field.options) {
        assert.ok(field.options.length >= 2);
        const values = field.options.map(option => option.value);
        assert.deepEqual([...new Set(values)], values);
        assert.ok(values.every(value => typeof value === 'string' && value.trim()));
        assert.ok(values.includes(sample.inputs[field.key]));
      } else {
        assert.ok(Number.isFinite(Number(sample.inputs[field.key])));
        if (field.min !== undefined) assert.ok(Number.isFinite(field.min));
        if (field.max !== undefined) assert.ok(Number.isFinite(field.max));
        if (field.min !== undefined && field.max !== undefined) assert.ok(field.min <= field.max);
      }
    }
  }

  /** A missing or blank input cannot produce a plausible-looking result. */
  static invalidInputs(definition) {
    for (const field of definition.fields) {
      if (field.visibleWhen && definition.sample.inputs[field.visibleWhen.key] !== field.visibleWhen.value) continue;
      const omit = {...definition.sample.inputs};
      delete omit[field.key];
      assert.throws(() => engine.evaluate(definition.id, omit), `#${definition.id}: missing ${field.key}`);
      for (const invalid of ['', '   ', null, undefined]) {
        assert.throws(() => engine.evaluate(definition.id, {...definition.sample.inputs, [field.key]: invalid}),
          `#${definition.id}: blank ${field.key}`);
      }
      const invalid = field.options ? 'not-a-calculator-option' : Infinity;
      assert.throws(() => engine.evaluate(definition.id, {...definition.sample.inputs, [field.key]: invalid}),
        `#${definition.id}: illegal ${field.key}`);
      if (!field.options && field.integer) {
        assert.throws(() => engine.evaluate(definition.id, {...definition.sample.inputs, [field.key]: 2.5}),
          `#${definition.id}: noninteger ${field.key}`);
      }
    }
  }
}

test('registers precisely the approved 1–80 range, without duplicates or unknown routes', () => {
  assert.equal(textile.length, 40);
  assert.equal(apparel.length, 40);
  assert.deepEqual(engine.list().map(item => item.id).sort((a,b) => a - b),
    Array.from({length: 80}, (_, i) => i + 1));
  const labels = engine.list().map(item => item.title);
  assert.equal(new Set(labels).size, 80);
  assert.throws(() => engine.evaluate(0, {}));
  assert.throws(() => engine.evaluate(81, {}));
});

for (const row of engine.list()) {
  test(`#${row.id} ${row.title}: schema, example, repeatability, blank and invalid inputs`, () => {
    const definition = engine.get(row.id);
    FormulaProof.schema(definition);
    const result = FormulaProof.example(definition, definition.sample.inputs, definition.sample.expected);
    FormulaProof.invalidInputs(definition);
    assert.deepEqual(engine.evaluate(row.id, definition.sample.inputs), result,
      `#${row.id}: rejected inputs must not change later results`);
  });
}

test('independent conversions, warp/weft, loop geometry and tubular roll fixtures', () => {
  // Physical baselines are chosen independently of the domain catalogue examples.
  FormulaProof.example(engine.get(1), {count:90,unit:'denier'},
    [59.05412469048323,100,10,100,90], 1e-7);
  FormulaProof.example(engine.get(2), {countA:50,unitA:'Nm',pliesA:2,countB:90,unitB:'denier',pliesB:1},
    [50,11.810824938096646], 1e-7);
  FormulaProof.example(engine.get(17), {epi:63.5,warp:15,warpCrimp:20,ppi:63.5,weft:20,weftCrimp:10},
    100, 1e-8);
  FormulaProof.example(engine.get(25), {tex:24,length:2.5,density:260}, 156, 1e-8);
  const roll = engine.get(31);
  FormulaProof.example(roll,{amount:64,from:'kg',gsm:200,width:80,widthBasis:'flat'},200,1e-8);
  FormulaProof.example(roll,{amount:90,from:'m',gsm:200,width:160,widthBasis:'open'},28.8,1e-8);
  assert.throws(() => engine.evaluate(31,{amount:64,from:'kg',gsm:200,width:0,widthBasis:'flat'}));
});

test('CIEDE2000 matches independently published Sharma supplementary pairs 1–3', () => {
  // https://www.hajim.rochester.edu/ece/sites/gsharma/ciede2000/ (supplementary test data)
  const reference={method:'de2000', L2:50,a2:0,b2:-82.7485,L1:50};
  [[2.6772,-79.7751,2.0425],[3.1571,-77.2803,2.8615],[2.8361,-74.0200,3.4412]]
    .forEach(([a1,b1,expected]) => FormulaProof.example(engine.get(45), {...reference,a1,b1},expected,0.000051));
  FormulaProof.example(engine.get(45), {method:'de2000',L1:62,a1:4,b1:-17,L2:62,a2:4,b2:-17},0,1e-10);
});

test('independent shrinkage, marker, loss allowance, SMV, quality and area-basis fixtures', () => {
  FormulaProof.example(engine.get(49),{target:70,shrink:12.5},80,1e-10);
  assert.throws(() => engine.evaluate(49,{target:70,shrink:100}));
  FormulaProof.example(engine.get(51),{area:2.4,length:2,width:1.5},80,1e-10);
  assert.throws(() => engine.evaluate(51,{area:3.1,length:2,width:1.5}));
  FormulaProof.example(engine.get(56),{net:80,rate:20,basis:'loss'},100,1e-10);
  FormulaProof.example(engine.get(56),{net:80,rate:20,basis:'buffer'},96,1e-10);
  assert.throws(() => engine.evaluate(56,{net:80,rate:100,basis:'loss'}));
  FormulaProof.example(engine.get(65),{observed:12,rating:85,allow:10,basis:'basic'},[10.2,11.22],1e-10);
  FormulaProof.example(engine.get(65),{observed:12,rating:85,allow:10,basis:'standard'},[10.2,11.333333333333334],1e-10);
  FormulaProof.example(engine.get(73),{inspected:20,defects:34,defective:15},[170,75],1e-10);
  assert.throws(() => engine.evaluate(73,{inspected:20,defects:34,defective:21}));
  FormulaProof.example(engine.get(75),{points:40,length:80,width:1.25,basis:'m'},40,1e-10);
  FormulaProof.example(engine.get(75),{points:40,length:80,width:1.25,basis:'yd'},33.4450944,1e-10);
});

test('measured GSM and both direct conversion directions; inactive measurement fields are not required', () => {
  // Exact international yd = .9144 m; avoirdupois ounce = 28.349523125 g.
  const conversion = 28.349523125 / (.9144 ** 2);
  const calculator = engine.get(30);
  FormulaProof.example(calculator,{basis:'swatch',mass:2.4,area:150},[160,160/conversion],1e-9);
  FormulaProof.example(calculator,{basis:'gsm',mass:2*conversion},[2*conversion,2],1e-9);
  FormulaProof.example(calculator,{basis:'oz',mass:2},[2*conversion,2],1e-9);
  assert.throws(() => engine.evaluate(30,{basis:'swatch',mass:2.4}));
});

test('registry data, result rows, and result arrays cannot be changed by callers', () => {
  const definitions = engine.list();
  const first = engine.get(1);
  assert.ok(Object.isFrozen(first));
  assert.ok(Object.isFrozen(first.fields));
  assert.ok(first.fields.every(Object.isFrozen));
  const rows = engine.evaluate(1,first.sample.inputs);
  assert.ok(Object.isFrozen(rows));
  assert.ok(rows.every(Object.isFrozen));
  assert.throws(() => { rows[0].value = 0; });
  if (!Object.isFrozen(definitions)) definitions.pop(); // a disposable copy is also safe
  assert.equal(engine.list().length,80);
});
