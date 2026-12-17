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

const decision = require('../decision-engines.js');

test('fabric booking distinguishes true loss, allowance and a missing stock limit', () => {
  const rows=[{label:'Body',grams:144,loss:8,stock:1600},{label:'Rib',grams:20,loss:5,stock:200}];
  const d=decision.fabric({quantity:10000,lossBasis:'loss'},rows);
  assert.ok(Math.abs(d.parts[0].kg-1565.2173913043478)<1e-10);
  assert.ok(Math.abs(d.parts[1].kg-210.526315789474)<1e-10);
  assert.equal(d.capacity,9500);
  assert.deepEqual(d.limit,['Rib']);
  assert.ok(Math.abs(decision.fabric({quantity:10000,lossBasis:'extra'},rows).parts[0].kg-1555.2)<1e-10);
  assert.equal(decision.fabric({quantity:1,lossBasis:'loss'},[{...rows[0],stock:''}]).capacity,null);
  assert.equal(decision.fabric({quantity:1,lossBasis:'loss'},[{...rows[0],stock:0}]).capacity,0);
  assert.throws(()=>decision.fabric({quantity:1,lossBasis:'loss'},[{...rows[0],loss:100}]),/loss or buffer/);
});

test('sewing rounds available output down and staffing up on a known shift',()=>{
  const v={shift:480,breaks:30,smv:12,efficiency:75};
  assert.equal(decision.sewing({...v,solve:'output',operators:20}).output,562);
  const r=decision.sewing({...v,solve:'staff',target:600});
  assert.equal(r.net,450);
  assert.equal(r.operators,22);
  assert.equal(r.output,618);
  assert.equal(decision.sewing({...v,solve:'staff',target:450}).operators,16);
  assert.throws(()=>decision.sewing({...v,breaks:480,solve:'output',operators:20}),/Break minutes/);
});

test('mixed carton plans isolate short sizes and volume-only mode mixes dimensions',()=>{
  const r=decision.cartons({length:60,width:40,height:30,unit:'cm'},[
    {label:'S',pieces:105,ratio:6},{label:'M',pieces:180,ratio:12},{label:'L',pieces:95,ratio:6}]);
  assert.equal(r.full,15);assert.equal(r.partial,1);assert.equal(r.loose,20);
  assert.deepEqual(r.leftovers.map(a=>a.left),[15,0,5]);assert.ok(Math.abs(r.cbm-1.152)<1e-12);
  const b=decision.volume([{length:60,width:40,height:30,unit:'cm',qty:100},{length:20,width:10,height:10,unit:'in',qty:2}]);
  assert.ok(Math.abs(b.cbm-7.265548256)<1e-9);
  assert.equal(decision.cartonLimit({length:60,width:40,height:30,unit:'cm',budget:8}).count,111);
  assert.equal(decision.cartonLimit({length:60,width:40,height:30,unit:'cm',budget:.072}).count,1);
  assert.throws(()=>decision.volume([{length:60,width:40,height:30,unit:'cm',qty:0}]),/carton quantity/);
});

test('woven reverse keeps warp contribution fixed and rejects an impossible low GSM',()=>{
  const v={epi:80,warp:30,warpUnit:'ne',warpCrimp:8,weft:24,weftUnit:'ne',weftCrimp:6};
  const r=decision.woven({...v,solve:'gsm',ppi:60});
  assert.ok(Math.abs(r.gsm-128.57059432716537)<1e-10);
  const reverse=decision.woven({...v,solve:'ppi',target:140});
  assert.equal(reverse.ppi,72);assert.ok(reverse.gsm>=140);
  assert.ok(decision.woven({...v,solve:'gsm',ppi:71}).gsm<140);
  assert.throws(()=>decision.woven({...v,solve:'ppi',target:60}),/Warp alone/);
});

test('dye recipe converts OWF and g/L independently, then checks total stock volume',()=>{
  const v={fabric:100,liquor:8};
  const rows=[{dose:1.2,basis:'owf',stock:60},{dose:2,basis:'gl',stock:200}];
  const r=decision.dye(v,rows);
  assert.deepEqual([r.bath,r.stock,r.diluent],[800,28,772]);
  assert.deepEqual(r.parts.map(a=>a.grams),[1200,1600]);
  assert.throws(()=>decision.dye(v,[{...rows[0],stock:.1}]),/exceed/);
});

test('thread orders aggregate equal colours but never round one combined spool total',()=>{
  const v={pieces:10000,waste:8,cone:5000,usable:95};
  const r=decision.thread(v,[{label:'Navy',seam:55,repeats:2,multiplier:5},
    {label:'navy',seam:45,repeats:1,multiplier:7},{label:'White',seam:25,repeats:2,multiplier:5}]);
  assert.equal(r.cone,4750);assert.equal(r.cones,26);
  assert.deepEqual(r.parts.map(a=>a.cones),[20,6]);
  assert.throws(()=>decision.thread({...v,usable:0},[{seam:25,repeats:2,multiplier:5}]),/usable cone/);
});

test('six workflow tools expose valid partial results without inventing a downstream total',()=>{
  const fabric=decision.fabric({quantity:1000,lossBasis:'loss'},[{grams:150,loss:'',stock:100},{grams:20,loss:0,stock:30}]);
  assert.equal(fabric.netTotal,170);assert.equal(fabric.total,null);assert.equal(fabric.capacity,null);
  assert.equal(fabric.parts[1].kg,20);
  const sewing=decision.sewing({shift:480,breaks:'',smv:12,efficiency:'',operators:20,solve:'output'});
  assert.deepEqual([sewing.output,sewing.breaksUnknown,sewing.efficiencyUnknown],[800,true,true]);
  assert.equal(decision.sewing({shift:450,breaks:0,smv:12,efficiency:75,operators:20,solve:'output'}).output,562);
  const pack={pieces:120,ratio:10};
  assert.deepEqual([decision.cartons({length:60,width:'',height:30,unit:'cm'},[pack]).full,decision.cartons({},[pack]).cbm],[12,null]);
  assert.throws(()=>decision.cartons({length:-3},[pack]),/outer length/);
  assert.equal(decision.volume([{length:60,width:40,height:30,unit:'cm'}]).cbm,null);
  assert.equal(decision.cartonLimit({length:60,width:40,height:30,unit:'cm'}).count,null);
  const woven=decision.woven({epi:80,warp:30,warpUnit:'ne',weft:24,weftUnit:'ne',warpCrimp:'',weftCrimp:0,ppi:60,solve:'gsm'});
  assert.deepEqual(woven.missingCrimp,['Warp']);
  assert.ok(Math.abs(woven.gsm-(80*590.541247/30+60*590.541247/24)/25.4)<1e-8);
  const dye=decision.dye({fabric:100,liquor:''},[{dose:1.2,basis:'owf',stock:''},{dose:2,basis:'gl',stock:200}]);
  assert.deepEqual(dye.parts.map(x=>x.grams),[1200,null]);assert.equal(dye.diluent,null);
  assert.throws(()=>decision.dye({fabric:100,liquor:8},[{dose:1.2,basis:'owf',stock:0}]),/stock g\/L/);
  const seam={seam:50,repeats:2,multiplier:5};
  const thread=decision.thread({pieces:1000,waste:'',cone:'',usable:''},[seam]);
  assert.deepEqual([thread.metres,thread.cones,thread.wasteUnknown],[5000,null,true]);
  assert.deepEqual(decision.thread({pieces:1000,waste:0,cone:5000,usable:100},[seam]).cones,1);
});

const {LoadMath,EQUIPMENT}=require('../container-planner.js');
test('area × GSM can estimate a material starting at the cutting table',()=>{
  const r=decision.fabric({quantity:10000,lossBasis:'loss'},[{label:'Body',basis:'area',area:8000,gsm:180,loss:8,stock:1600}]);
  assert.equal(r.parts[0].netGrams,144);
  assert.equal(r.capacity,10222);
  assert.ok(Math.abs(r.total-1565.2173913043)<1e-8);
});
test('jacket planner proves exact research fixture by orientation and lower route limit',()=>{
  const base={...EQUIPMENT.hc,cl:3.2,cw:5,ch:5,dw:230,dh:255,extra:100,road:''};
  const box={l:60,w:40,h:40,pcs:12,gross:15,stack:6};
  const r=LoadMath.plan(base,box,20000);
  assert.deepEqual(r.layouts.map(o=>[o.layer,o.pieces]),[[100,7200],[90,6480],[110,7920]]);
  assert.equal(r.pieces,7920);assert.equal(r.cartons,660);assert.equal(r.cartonCbm,.096);
  assert.equal(r.containers,3);assert.equal(r.finalCartons,347);assert.equal(r.lastCartonPieces,8);
  assert.equal(LoadMath.plan({...base,road:9100},box).pieces,7200);
  assert.equal(LoadMath.plan({...base,dh:39},box).pieces,0);
  assert.equal(LoadMath.plan(base,{...box,stack:1}).cartons,110);
  assert.throws(()=>LoadMath.plan(base,{...box,gross:''}),/sealed gross/);
});
test('garment results separate envelope, packed CBM and order; count partial cartons conservatively',()=>{
  const eq={...EQUIPMENT.hc,cl:3.2,cw:5,ch:5,dw:230,dh:255,extra:100,road:''};
  const box={l:60,w:40,h:40,pcs:12,gross:15,stack:6};
  const at=order=>LoadMath.plan(eq,box,order);
  const r=at(7921);
  assert.ok(Math.abs(r.insideCbm-76.34304)<1e-9);
  assert.equal(r.clearCbm,73.14);
  assert.equal(r.packedCbm,63.36);
  assert.ok(Math.abs(r.orderCbm-63.456)<1e-9);
  assert.equal(r.overflow,1);assert.equal(r.finalPieces,1);assert.equal(r.finalCbm,.096);
  assert.equal(at(7920).containers,1);assert.equal(r.containers,2);
  assert.equal(at(23761).containers,4);
  assert.equal(at(null).orderCbm,null);
  const capped=LoadMath.plan({...eq,cbm:50},box,7000);
  assert.equal(capped.cartons,520);assert.equal(capped.pieces,6240);assert.equal(capped.containers,2);
  assert.deepEqual(capped.constraints,['Agreed CBM']);
  const noFit=LoadMath.plan({...eq,cbm:.05},box,100);
  assert.equal(noFit.containers,null);assert.equal(noFit.overflow,100);
});
test('basic carton estimate ignores only absent checks, retains known limits and rejects invalid details',()=>{
  const eq={...EQUIPMENT.hc,cl:3.2,cw:5,ch:5,extra:100};
  const box={l:60,w:40,h:40,pcs:12,gross:'',stack:''};
  const at=(equipment,input)=>LoadMath.plan(equipment,input,20000,{allowUnknown:true});
  const sizeOnly=at(eq,box);
  assert.equal(sizeOnly.pieces,7920);
  assert.equal(sizeOnly.loadKg,null);
  assert.equal(sizeOnly.estimate,true);
  assert.equal(sizeOnly.weightUnchecked,true);
  assert.equal(sizeOnly.stackUnchecked,true);
  assert.equal(at({...eq,cbm:50},box).pieces,6240);
  assert.equal(at(eq,{...box,stack:2}).pieces,2640);
  const weightOnly=at({...eq,road:9100},{...box,gross:15});
  assert.equal(weightOnly.pieces,7200);
  assert.equal(weightOnly.weightUnchecked,false);
  assert.equal(weightOnly.stackUnchecked,true);
  assert.equal(at(eq,{...box,gross:15,stack:6}).estimate,false);
  assert.throws(()=>at(eq,{...box,stack:'0'}),/stack layers/);
  assert.throws(()=>at(eq,{...box,pcs:''}),/pieces per carton/);
});
test('proposed carton contains the folded items in a whole grid and honors hard dimensions',()=>{
  const q={l:36,w:28,h:5,qty:12,wall:2,maxL:80,maxW:70,maxH:55};
  const candidates=LoadMath.size(q);
  assert.ok(candidates.length);
  for(const r of candidates){
    assert.ok(r.a*r.b*r.c>=12);
    assert.ok(r.L<=q.maxL&&r.W<=q.maxW&&r.H<=q.maxH);
    assert.ok(r.L>=r.a*(r.rotated?q.w:q.l)+q.wall);
    assert.ok(r.W>=r.b*(r.rotated?q.l:q.w)+q.wall);
    assert.ok(r.H>=r.c*q.h+q.wall);
  }
  assert.deepEqual(LoadMath.size({...q,maxL:25,maxW:30}),[]);
});
test('a previously cached Calculator HTML tries the network first and keeps only its own offline fallback',async()=>{
  const {readFileSync}=require('node:fs'),vm=require('node:vm'),path=require('node:path');
  const callbacks={};
  let requested=null,fail=false;
  const stale={id:'old-calculator'},fresh={ok:true,clone:()=>({})};
  vm.runInNewContext(readFileSync(path.join(__dirname,'../../../service-worker.js'),'utf8'),{
    self:{location:{origin:'https://vesaent.test'},addEventListener:(name,fn)=>{callbacks[name]=fn;}},
    URL,Response,fetch:async (r,o)=>{requested=o.cache;if(fail)throw Error('offline');return fresh;},
    caches:{open:async()=>({match:async()=>stale,put:async()=>{}})}
  });
  const check=async()=>{
    let response;
    callbacks.fetch({request:{method:'GET',mode:'navigate',url:'https://vesaent.test/apps/textile-apparel-calculator/'},respondWith:p=>{response=p;},waitUntil:()=>{}});
    return response;
  };
  assert.equal(await check(),fresh);assert.equal(requested,'no-store');
  fail=true;assert.equal(await check(),stale);
});

const {BuyerCartonMath}=require('../container-planner.js');
const buyer=(extra={})=>BuyerCartonMath.read({oL:60,oW:40,oH:32,iL:58,iW:38,iH:28,uL:22,uW:16,uH:4,
  unitPieces:1,net:240,wrap:10,tare:600,limit:15,wall:2,...extra});
test('buyer carton combines upright strip geometry and independently checked gross cap',()=>{
  const d=buyer();
  assert.equal(d.perLayer,5);
  assert.equal(d.weightUnits,57);
  const r=BuyerCartonMath.capacity(d);
  assert.deepEqual([r.pcs,r.partial,r.limitedBy],[35,false,['Carton space']]);
  const tall=BuyerCartonMath.capacity(buyer({uH:2}));
  assert.deepEqual([tall.pcs,tall.limitedBy],[57,['Buyer gross limit']]);
  assert.equal(BuyerCartonMath.capacity(buyer({uL:70})).pcs,0);
  assert.equal(BuyerCartonMath.capacity(buyer({uH:35})).pcs,0);
  assert.equal(BuyerCartonMath.capacity(buyer({limit:.5})).pcs,0);
});
test('buyer carton never splits sealed units or substitutes unknown weight inputs',()=>{
  const bundled=buyer({unitPieces:10,net:2400,wrap:100,iH:''});
  assert.deepEqual([bundled.weightUnits,BuyerCartonMath.capacity(bundled).pcs,BuyerCartonMath.capacity(bundled).partial],[5,50,true]);
  assert.match(BuyerCartonMath.option(bundled,57).error,/whole pack-unit/);
  assert.equal(BuyerCartonMath.capacity(buyer({wrap:''})).partial,true);
  assert.equal(BuyerCartonMath.capacity(buyer({limit:''})).partial,true);
  assert.equal(BuyerCartonMath.capacity(buyer({iH:'',limit:''})).pcs,null);
  assert.equal(BuyerCartonMath.capacity(buyer({unitPieces:''})).pcs,null);
});
test('buyer compare preserves changing sealed height, net and gross, CBM and strict fractional cap',()=>{
  const [a,b]=BuyerCartonMath.comparison(buyer({variant:'compare'}),{countA:40,heightA:22,countB:60,heightB:32});
  assert.deepEqual([a.h,a.netKg,a.grossKg,a.cbm,a.over],[22,9.6,10.6,.0528,false]);
  assert.deepEqual([b.h,b.netKg,b.grossKg,b.cbm,b.over],[32,14.4,15.6,.0768,true]);
  assert.equal(BuyerCartonMath.option(buyer({variant:'compare'}),50).h,42);
  assert.equal(BuyerCartonMath.option(buyer({limit:14.9996}),40,{grossKg:15}).over,true);
  assert.equal(BuyerCartonMath.option(buyer(),40,{grossKg:15.0004}).over,true);
  assert.equal(BuyerCartonMath.option(buyer(),40,{grossKg:15}).over,false);
  assert.match(BuyerCartonMath.option(buyer(),40,{grossKg:5}).error,/lower than garment net/);
  assert.throws(()=>buyer({iL:65,variant:'compare'}),/cannot exceed/);
});

test('13 scoped calculators preserve full sample output and expose only usable partial rows',()=>{
  const check=(id,raw,expected)=>assert.deepEqual(engine.evaluateAvailable(id,raw).map(row=>[row.label,row.value]),expected);
  check(4,{twist:1000,unit:'TPM'},[['Turns per inch',25.4],['Turns per metre',1000]]);
  check(41,{lb:50,la:48,wb:40},[['Length change',-4]]);
  check(41,{wb:40,wa:39},[['Width change',-2.5]]);
  check(44,{base:10,relaxed:11},[['Growth',10]]);
  const marker=engine.evaluateAvailable(52,{aLen:9,aSets:6,bLen:8.4,bSets:6});
  assert.equal(marker.length,1);assert.equal(marker[0].label,'Fabric saved');assert.ok(Math.abs(marker[0].value-.1)<1e-12);
  check(57,{stitch:'301',length:4},[]);
  check(57,{stitch:'301',length:4,factor:0},[['Before wastage · Coats reference',10]]);
  check(57,{stitch:'other',length:4,factor:0},[]);
  check(60,{relaxed:60,overlap:2},[['Cut length',62]]);
  check(60,{relaxed:60,overlap:0},[['Cut length',60]]);
  check(63,{pcs:21,heads:10},[['Embroidery batches',3]]);
  check(63,{pcs:21,heads:10,stitches:6000,spm:600},[['Embroidery batches',3],['Stitching only · handling not included',30]]);
  check(65,{observed:10,rating:90},[['Basic time',9]]);
  check(68,{aTime:2,aCount:2,bTime:3},[['Operation A',60]]);
  check(68,{aTime:2,aCount:2,bTime:3,bCount:1},[['Operation A',60],['Operation B',20],['Lowest capacity among entered operations',20]]);
  check(73,{inspected:100,defects:0},[['DHU',0]]);
  check(73,{inspected:100,defective:7},[['Defective rate',7]]);
  assert.throws(()=>engine.evaluateAvailable(73,{inspected:100,defective:101}),/cannot exceed/);
  assert.throws(()=>engine.evaluateAvailable(73,{inspected:100,defective:7,defects:6}),/cannot exceed/);
  check(77,{body:.2,priceBody:5,rib:.03},[['Body',1],['Subtotal · completed components only',1]]);
  check(79,{fresh:20000,reused:'',output:1000},[['Freshwater',20]]);
  check(79,{fresh:'',reused:0,output:1000},[['Reuse',0]]);
  check(80,{electric:600,thermal:'',output:400},[['Electricity',1.5]]);
  check(80,{electric:600,thermal:0,output:400},[['Electricity',1.5],['Thermal',0],['Total',1.5]]);
  assert.throws(()=>engine.evaluateAvailable(80,{electric:600,thermal:-1,output:400}),/at least 0/);
  for(const id of [4,41,44,52,57,60,63,65,68,73,77,79,80]){
    const data=engine.get(id).sample.inputs;
    assert.deepEqual(engine.evaluateAvailable(id,data),engine.evaluate(id,data),'full output parity #'+id);
  }
  assert.throws(()=>engine.evaluate(65,{observed:10,rating:90}),/Allowance is required/);
});

test('measured 40-piece carton rejects 60 and reports spare space without shrinking CBM',()=>{
  const data={oL:60,oW:40,oH:22,iL:56,iW:36,iH:20,uL:28,uW:18,uH:2,unitPieces:1,net:230,wrap:10,tare:600,limit:15,wall:2};
  const fixed=BuyerCartonMath.read(data);
  assert.equal(BuyerCartonMath.capacity(fixed).pcs,40);
  assert.equal(BuyerCartonMath.check(fixed,{checkCount:40}).space.status,'fits');
  const unsafe=BuyerCartonMath.check(fixed,{checkCount:60});
  assert.equal(unsafe.over,false,'15 kg passes, so geometry must reject');
  assert.deepEqual(unsafe.space,{status:'exceeds',maxUnits:40,requiredOuter:32});
  const [a,b]=BuyerCartonMath.comparison(BuyerCartonMath.read({...data,variant:'compare'}),{countA:40,heightA:22,countB:60,heightB:22});
  assert.equal(a.space.status,'fits');assert.equal(b.space.status,'exceeds');
  const roomy=BuyerCartonMath.check(BuyerCartonMath.read({...data,iH:30,oH:32}),{checkCount:40});
  assert.equal(roomy.space.status,'spare');assert.equal(roomy.cbm,.0768);
  const unknown=BuyerCartonMath.check(BuyerCartonMath.read({...data,iH:'',wall:'',uH:''}),{checkCount:60});
  assert.equal(unknown.space.status,'unchecked');
  const [knownTooTall]=BuyerCartonMath.comparison(BuyerCartonMath.read({...data,wall:'',variant:'compare'}),{countA:60,heightA:22});
  assert.equal(knownTooTall.space.status,'exceeds','minimum stack is taller than the outer carton');
});
test('first answers follow material decisions; source-dependent outputs are not guessed',()=>{
  const available=(n,raw)=>engine.evaluateAvailable(n,raw);
  const ply=available(2,{countA:30,unitA:'Ne',pliesA:2});
  assert.ok(Math.abs(ply[0].value-39.36941649654904)<1e-10);assert.ok(Math.abs(ply[1].value-15)<1e-10);
  assert.deepEqual(available(32,{price:3,from:'m'}).map(x=>x.value),[3,2.7432]);
  assert.equal(available(32,{price:3,from:'kg'}).length,0);
  assert.equal(engine.evaluate(19,{width:20.01,epi:100,selvedge:0})[0].value,2001);
  assert.equal(engine.evaluate(19,{width:20.010000000000005,epi:100,selvedge:0})[0].value,2002);
  assert.equal(available(19,{width:60,epi:80})[0].value,4800);
  assert.ok(Math.abs(engine.evaluate(28,{rpm:30,needles:2000.5,feeds:60,loop:3,efficiency:80,tex:25})[0].value-12.96324)<1e-9);
  assert.ok(Math.abs(available(23,{speed:500,ppi:50,minutes:480})[1].value-121.92)<1e-9);
  assert.equal(available(55,{length:5,plies:20})[0].value,100);
  assert.equal(available(61,{area:2,strip:4})[0].value,50);
  assert.equal(available(78,{standard:.2,output:1000})[0].value,200);
  assert.ok(Math.abs(available(76,{low:48,high:52,sigma:.5})[0].value-4/3)<1e-9);
  const ids=[2,10,12,17,19,23,28,32,43,46,55,61,62,76,78];
  for(const id of ids){const sample=engine.get(id).sample.inputs;assert.deepEqual(available(id,sample),engine.evaluate(id,sample),String(id));}
});

test('target count drafts inside dimensions until allowance is known, and never splits blisters',()=>{
  const d={l:28,w:18,h:2,qty:40};
  const inside=LoadMath.size(d);
  assert.ok(inside.length&&inside.every(box=>box.outerKnown===false&&box.packUnits===40&&box.a*box.b*box.c>=40));
  const outside=LoadMath.size({...d,wall:2});
  assert.ok(outside.length&&outside.every(box=>box.outerKnown));
  assert.throws(()=>LoadMath.size({...d,qty:41,packPieces:2}),/whole packs/);
  assert.ok(LoadMath.size({...d,packPieces:2}).every(box=>box.packUnits===20&&box.qty===40));
});
