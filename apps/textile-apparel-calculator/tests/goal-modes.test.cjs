/** Numerical acceptance for separate goal recipes. Runs without a browser,
 * account, or saved data. Measurements are synthetic, not shipment approval. */
'use strict';
const test=require('node:test'), assert=require('node:assert/strict');

test('Textile known-input goals',()=>{

const a=require('node:assert/strict'), vm=require('node:vm'), fs=require('node:fs'), path=require('node:path');
const f=path.join(__dirname,'../textile-goal-modes.js');
const {goals}=require(f);
const ctx=vm.createContext({}); vm.runInContext(fs.readFileSync(f,'utf8'),ctx);
a.deepEqual(Object.keys(ctx.VesaTextileGoalModes.goals),Object.keys(goals));
a.deepEqual(Object.keys(goals).map(Number),Array.from({length:40},(_,i)=>i+1));
let checks=0,modes=0;
const get=(id,index)=>goals[id].modes[index];
const covered=new Set();

function expect(id,index,v,exp){
  const mode=get(id,index);a.deepEqual(Object.keys(v).sort(),mode.fields.map(f=>f.key).sort());
  mode.fields.forEach(f=>f.options?a.ok(f.options.some(o=>o.value===v[f.key])):a.ok(Number.isFinite(v[f.key])&&v[f.key]>=f.min&&v[f.key]<=f.max&&(!f.integer||Number.isInteger(v[f.key]))));
  const out=mode.solve(v); a.equal(out.length,exp.length);
  out.forEach((p,i)=>{a.ok(p.label&&typeof p.unit==='string');a.ok(Math.abs(p.value-exp[i])<=Math.max(1,Math.abs(exp[i]))*1e-10, id+': '+p.value+' != '+exp[i]);});
  covered.add(mode);checks++;
}

for(const e of Object.values(goals)){
  a.ok(e.note);a.ok(Object.isFrozen(e));const seen=new Set();
  for(const m of e.modes){
    modes++;a.ok(m.key.match(/^[a-z][a-z-]+$/));a.ok(!seen.has(m.key));seen.add(m.key);const keys=new Set();
    for(const f of m.fields){
      a.ok(!keys.has(f.key));keys.add(f.key);a.ok(f.label&&typeof f.unit==='string');a.ok(Object.isFrozen(f));
      if(f.options)a.equal(new Set(f.options.map(o=>o.value)).size,f.options.length);
      else a.ok(f.min<=f.max&&typeof f.integer==='boolean');
    }
  }
}

expect(2,0,{target:55,known:20,unit:'tex',pliesA:2,pliesB:1},[15]);
expect(3,0,{length:80000,tex:25},[2]);
expect(4,0,{multiplier:5.08,ne:25},[25.4,1000]);
expect(4,1,{twist:1000,unit:'TPM',multiplier:5.08},[25]);
expect(5,0,{tenacity:16,tex:25},[400]);
expect(6,0,{gauge:250,elongation:10},[25,275]);
expect(8,0,{target:110,actual:8,agreed:10},[108]);
expect(9,0,{feed:6000,draft:6},[1000]);expect(9,1,{delivery:1000,draft:6},[6000]);
const ring={target:19.2,rpm:12000,tpm:600,spindles:100,minutes:480,tex:25};
expect(10,0,ring,[80]);expect(10,0,{...ring,target:24},[100]);
expect(11,0,{finish:97,contraction:3},[100]);
expect(12,0,{output:28.8,heads:20,efficiency:80,tex:30},[1000]);
expect(13,0,{raw:1000,prep:90,spin:80,wind:100},[900,720,720,280]);
expect(16,0,{total:100,target:70,shareA:100,shareB:50},[40,60]);
expect(16,0,{total:100,target:50,shareA:100,shareB:50},[0,100]);
const woven={gsm:104,epi:50.8,warp:20,warpCrimp:10,weft:30,weftCrimp:0};
expect(17,0,woven,[50.8]);expect(18,0,{span:100,crimp:8},[108]);
expect(19,0,{ends:4832,epi:80,selvedge:32},[59.9875,60]);
expect(20,0,{reed:30,denting:3},[90]);expect(21,0,{available:100,ends:4000,tex:25},[1000]);
expect(22,0,{available:4,picks:100000,tex:25},[1.6]);
expect(23,0,{target:91.44,speed:500,ppi:50,minutes:480},[75]);
expect(24,0,{before:100,addon:8},[8,108]);
expect(25,0,{gsm:180,tex:20,density:300},[3]);
expect(25,1,{gsm:180,tex:20,length:3},[300]);
expect(26,0,{density:270,courses:18},[15]);
expect(27,0,{target:12.5,tex:25},[4]);
expect(28,0,{target:12.96,needles:2000,feeds:60,loop:3,tex:25,efficiency:80},[30]);
expect(28,0,{target:12.96324,needles:2000.5,feeds:60,loop:3,tex:25,efficiency:80},[30]);
expect(29,0,{stitches:100,loop:3},[300]);expect(30,0,{gsm:180,area:100},[1.8]);
expect(31,0,{weight:20,length:69.44444444444444,width:160,widthBasis:'open'},[180]);
expect(31,0,{weight:20,length:69.44444444444444,width:80,widthBasis:'flat'},[180]);
expect(32,0,{basis:'yd',price:2.7432},[3,2.7432]);
expect(32,0,{basis:'m',price:3},[3,2.7432]);expect(32,0,{basis:'m',price:0},[0,0]);
expect(33,0,{bath:320,weight:40},[8]);
expect(34,0,{grams:1000,batch:40},[2.5]);expect(34,1,{grams:1000,batch:320},[3.125]);
expect(35,0,{stock:100,stockVolume:2,diluent:8},[20,10]);
expect(36,0,{dry:100,pickup:70},[70,170]);expect(37,0,{addon:3.5,pickup:70},[5]);
expect(38,0,{initial:100,exhaustion:88},[12]);expect(38,0,{initial:100,exhaustion:100},[0]);
expect(39,0,{target:90,yield:90},[100,10]);expect(39,1,{input:100,yield:90},[90,10]);
expect(40,0,{target:210.5263157894737,length:-10,width:-5,mass:0},[180]);
expect(40,1,{initial:180,finish:210.5263157894737,length:-10,width:-5},[0]);

for(const [id,n,inputs,msg] of [
  [2,0,{target:39,known:20,unit:'tex',pliesA:2,pliesB:1},/exceed/],
  [10,0,{...ring,target:25},/theoretical/], [16,0,{total:100,target:70,shareA:70,shareB:70},/many/],
  [16,0,{total:100,target:30,shareA:100,shareB:50},/between/],
  [17,0,{...woven,gsm:30},/warp alone/], [19,0,{ends:4,epi:80,selvedge:5},/exceed/],
  [31,0,{weight:20,length:70,width:160,widthBasis:'unknown'},/width basis/],
  [32,0,{basis:'kg',price:3},/length basis/], [37,0,{addon:71,pickup:70},/cannot exceed pickup/]
]) {a.throws(()=>get(id,n).solve(inputs),msg);checks++;}
a.equal(covered.size,42,'Keep coverage of every originally released textile mode. Additional modes have their own acceptance suite.');
console.log({entries:Object.keys(goals).length,modes,checks,browserAndNodeEntry:true});

});

test('Apparel known-input goals',()=>{

const assert=require('node:assert/strict');
const fs=require('node:fs');
const vm=require('node:vm');
const path=require('node:path');
const file=path.join(__dirname,'../apparel-goal-modes.js');
const {goals}=require(file);
const browser={};
vm.runInNewContext(fs.readFileSync(file,'utf8'),browser);
assert.deepEqual(Object.keys(goals),Array.from({length:40},(_,i)=>String(i+41)));
assert.deepEqual(Object.keys(browser.VesaApparelGoalModes.goals),Object.keys(goals));
const good=[
 [63,1,{pieces:21,available:25,stitches:6000,spm:600,handling:2},[11,2,12]],
 [41,0,{before:50,change:-4},[48]], [42,0,{span:40,limit:5},[2]], [43,0,{base:10,stretch:30},[13]],
 [44,0,{base:10,peak:15,recovery:80},[11,10]], [48,0,{fabric:400,target:70},[280]],
 [49,0,{cut:50/.95,shrink:5},[50]], [50,0,{base:50,next:54,steps:2},[2]],
 [51,0,{area:6,width:1.5,target:80},[5]], [52,0,{aLen:9,aSets:6,bSets:6,save:.1},[8.4,1.4]],
 [53,0,{stock:21,length:9,sets:10},[20,2,3]],
 [54,0,{area:.8,gsm:180,quantity:1000},[144,144]], [54,1,{area:.8,gsm:180,stock:144.02},[1000]],
 [55,0,{length:5,allow:.1,stock:101.99},[19,5.09]], [55,0,{length:5,allow:.1,stock:102},[20,0]],
 [56,0,{basis:'loss',gross:100,rate:5},[95]], [56,1,{basis:'loss',gross:100,net:95},[5]],
 [56,1,{basis:'buffer',gross:100,net:95},[100*5/95]],
 [57,0,{budget:11,factor:2.5,extra:10},[4]], [58,0,{count:3,usable:5000},[15000,10000]], [58,0,{count:0,usable:5000},[0]],
 [60,0,{seam:75,ratio:1.25,overlap:2},[60,62]], [61,0,{binding:42.5,strip:4,yield:85},[2]],
 [62,0,{available:8,area:.6,width:1,eff:75},[10]],
 [63,0,{available:35.99,heads:10,stitches:6000,spm:600,handling:2},[20,2,12]],
 [63,0,{available:36,heads:10,stitches:6000,spm:600,handling:2},[30,3,12]],
 [64,0,{paste:8.4,area:.12,deposit:70},[1000,8.4]],
 [65,0,{standard:10,rating:90,basis:'standard',allow:10},[9,10]],
 [65,0,{standard:9.9,rating:90,basis:'basic',allow:10},[9,10]],
 [66,0,{pieces:300,smv:12,attended:4800},[75,3600]],
 [67,0,{pieces:300,smv:12,eff:75},[4800]], [67,1,{pieces:300,minutes:4800,eff:75},[12]],
 [68,0,{cycle:2,rate:60},[2,60]], [68,0,{cycle:2,rate:61},[3,90]],
 [69,0,{work:14,stations:4,eff:87.5},[4,3.5]], [70,0,{time:450,takt:1.5},[300]],
 [71,0,{rate:60,target:5},[300]], [72,0,{budget:2.4,smv:12,eff:75},[.15]],
 [73,0,{inspected:100,limit:151},[151]], [73,1,{inspected:73,limit:5},[3]],
 [74,0,{processed:99,target:95},[95,4]],
 [75,0,{basis:'m',length:100,width:1.5,limit:20},[30]],
 [75,0,{basis:'yd',length:100,width:1.5,limit:20*.9144**2},[30]],
 [76,0,{low:48,high:52,target:4/3},[.5]], [76,1,{low:48,high:52,sigma:.5,target:1},[49.5,50.5,4/3]],
 [76,1,{low:48,high:52,sigma:.5,target:4/3},[50,50,4/3]],
 [77,0,{budget:1.5,others:.5,usage:.2},[5]], [78,0,{rate:.2,pieces:1000,limit:10},[200,220]],
 [79,0,{output:1000,target:20},[20000]], [80,0,{output:400,target:4,electric:600},[3600,1600]]
];
const checked=new Set();
for(const [id,num,v,want] of good){
 const mode=goals[id].modes[num], actual=mode.solve(v);
 checked.add(id+'/'+mode.key);
 assert.deepEqual(Object.keys(v).sort(),mode.fields.map(f=>f.key).sort(),id+' schema');
 for(const f of mode.fields){
   const value=v[f.key];
   if(f.options)assert.ok(f.options.some(o=>o.value===value),id+' '+f.key);
   else assert.ok(value>=f.min&&value<=f.max&&(!f.integer||Number.isInteger(value)),id+' '+f.key);
 }
 assert.equal(actual.length,want.length,id);
 actual.forEach((row,i)=>assert.ok(row.label&&typeof row.unit==='string'&&Math.abs(row.value-want[i])<=1e-8,JSON.stringify({id,key:mode.key,row,want})));
}
const guards=[
 [63,1,{pieces:1,available:11,stitches:6000,spm:600,handling:2},/one complete batch/],
 [44,0,{base:10,peak:10,recovery:80},/exceed original/], [44,0,{base:10,peak:15,recovery:301},/non-positive/],
 [50,0,{base:50,next:50,steps:0},/unique increment/],
 [52,0,{aLen:9,aSets:6,bSets:6,save:1.5},/no positive/],
 [56,0,{basis:'loss',gross:100,rate:100},/below 100/],
 [56,1,{basis:'buffer',gross:99,net:100},/below the net/],
 [65,0,{standard:10,rating:90,basis:'standard',allow:100},/below 100/],
 [76,1,{low:48,high:52,sigma:1,target:1},/impossible/],
 [76,0,{low:52,high:48,target:1},/exceed lower/],
 [77,0,{budget:1.5,others:1.51,usage:.2},/already exceed/],
 [80,0,{output:400,target:4,electric:1601},/Electricity alone/]
];
for(const [id,num,v,re] of guards)assert.throws(()=>goals[id].modes[num].solve(v),re,id);
assert.deepEqual(Object.entries(goals).filter(([,g])=>!g.modes.length).map(([id])=>Number(id)),[45,46,47,59]);
const modeCount=Object.values(goals).flatMap(g=>g.modes).length;
assert.equal(checked.size,42,'Keep coverage of every originally released apparel mode. Additional modes have their own acceptance suite.');
console.log(JSON.stringify({ids:Object.keys(goals).length,modeCount,goldenFixtures:good.length,guardFixtures:guards.length,legacyModesExercised:checked.size,browserExport:true}));

});

test('Six Quick Desk alternate goals and decimal/unknown boundaries',()=>{
  const {goals}=require('../workflow-goal-modes.js');
  const outputs={fabric:'5,000 pcs',sewing:'75%',cartons:'26.6 cm',woven:'78 EPI',dye:'100 kg',thread:'1,000 pcs'};
  assert.deepEqual(Object.keys(goals),Object.keys(outputs));
  for(const [key,mode] of Object.entries(goals)){
    assert.equal(mode.solve(mode.example).value,outputs[key],key);
    assert.throws(()=>mode.solve({}),/Enter/i,key);
  }
  assert.equal(goals.thread.solve({goalStock:.3,goalRate:.1}).value,'3 pcs');
  assert.equal(goals.thread.solve({goalStock:.299,goalRate:.1}).value,'2 pcs');
  assert.equal(goals.cartons.solve({goalCbm:64,goalCartons:800,goalLength:60,goalWidth:40}).value,'33.3 cm');
});
test('Volume height and modeled one-unit height are distinct',()=>{
  const {CartonBudgetMath:m,EQUIPMENT}=require('../container-planner.js');
  const eq={...EQUIPMENT.hc,cl:10,cw:5,ch:5};
  for(const [count,boxes,volume,geom,layers] of [[40,1000,26.6,26.5,10],[50,800,33.3,33.1,8]]){
    const bare=m.row(40000,64,60,40,count,null);
    assert.equal(bare.cartons,boxes);
    assert.equal(bare.volumeHeight,volume);
    assert.equal(bare.layoutHeight,null);
    const model=m.row(40000,64,60,40,count,eq);
    assert.equal(model.layoutHeight,geom);
    assert.equal(model.layers,layers);
    assert.ok(bare.volumeHeight*60*40*boxes/1e6<=64);
  }
  assert.equal(m.row(40001,64,60,40,40,null).cartons,1001);
  assert.equal(m.row(40000,64,241,240,40,eq).layoutHeight,0);
});
