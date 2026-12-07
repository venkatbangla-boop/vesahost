import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkMaterialLots as check,materialAmount} from './checked.mjs';
const variant={style:'Polo',colour:'Navy',size:'M'};
const po={practice:true,orderId:'M1',revision:'R2',site:'North',sourceCheckId:'check-2',rows:[{...variant,quantity:1000}]};
const lot={id:'DYE-01',bom:'V2',unit:'kg',booked:'300',received:'300',released:'300',allocated:'300',issued:'150',qa:'Released in practice',qaReference:'QA-2',expiry:'2026-12-31',otherOrder:false};
const input={name:'Polo fabric',variant,bom:'V2',unit:'kg',asOf:'2026-12-08',required:'300',basis:'Reviewed consumption',basisReference:'USAGE-2',lots:[lot]};
test('300 kg allocated on earlier BOM does not prove material ready',()=>{
 const r=check(po,{...input,basis:'Usage conflict',lots:[{...lot,bom:'V1'}]});
 assert.equal(r.state,'Review needed');assert.equal(materialAmount(r.allocated),300);assert.equal(r.unallocated,0);assert.equal(r.eligible,0);
 assert.match(r.lots[0].notes.join(),/Earlier BOM/);
 const current=check(po,input);assert.equal(materialAmount(current.eligible),300);assert.equal(materialAmount(current.remainingToIssue),150);
 assert.equal(current.state,'Practice coverage recorded');assert.equal(current.productionReleased,false);
});
test('unit, duplicate and quantity boundaries do not manufacture availability',()=>{
 assert.throws(()=>check(po,{...input,lots:[{...lot,unit:'m'}]}),/different unit/);
 assert.throws(()=>check(po,{...input,lots:[lot,{...lot,id:'dye-01'}]}),/once/);
 assert.throws(()=>check(po,{...input,lots:[{...lot,received:'260'}]}),/cannot exceed receipts/);
 assert.throws(()=>check(po,{...input,lots:[{...lot,allocated:'149'}]}),/exceeds QA release or allocation/);
 assert.throws(()=>check(po,{...input,unit:'pcs',required:'2.5',lots:[{...lot,unit:'pcs'}]}),/pieces must be whole/);
});
test('expiry, cross-PO claims and pending quality are review states, not zero usage',()=>{
 for(const change of [{expiry:'2026-12-07'},{otherOrder:true},{qa:'Pending',released:'0',issued:'0'}]){
  const r=check(po,{...input,lots:[{...lot,...change}]});assert.equal(r.state,'Review needed');assert.equal(r.unallocated,0);assert.equal(r.eligible,0);
 }
 const r=check(po,{...input,required:'300.001'});assert.equal(materialAmount(r.uncovered),0.001);
});
test('old checks remain frozen and cannot reopen on a different PO or site',async()=>{
 const {saveMaterialCheck,openMaterialCheck}=await import('./checked-copies.mjs');
 const m=new Map(),s={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)},at='2026-12-08T00:00:00Z';
 const older={...input,basis:'Usage conflict',lots:[{...lot,bom:'V1',price:'OMIT'}]};
 assert.equal(saveMaterialCheck(s,po,older,at),1);
 assert.equal(saveMaterialCheck(s,po,input,at),2);
 assert.equal(openMaterialCheck(s,po,1).result.state,'Review needed');
 assert.equal(openMaterialCheck(s,po,2).result.state,'Practice coverage recorded');
 assert.doesNotMatch([...m.values()][0],/OMIT/);
 assert.throws(()=>openMaterialCheck(s,{...po,site:'Other'},1),/do not match/);
});
test('same-site saved practice claims are flagged across orders; quantity and history stay frozen',async()=>{
 const {saveMaterialCheck,refreshMaterialCheck,openMaterialCheck,currentMaterialCheck}=await import('./checked-copies.mjs');
 const m=new Map(),s={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)},at='2026-12-08T00:00:00Z';
 const other={...po,orderId:'ANOTHER',sourceCheckId:'check-other'};
 const south={...other,site:'South',sourceCheckId:'check-south'};
 saveMaterialCheck(s,po,input,at);
 assert.equal(refreshMaterialCheck(s,other,input).result.state,'Review needed');
 assert.match(refreshMaterialCheck(s,other,input).result.lots[0].notes.join(),/another saved practice/);
 assert.equal(refreshMaterialCheck(s,south,input).result.state,'Practice coverage recorded');
 saveMaterialCheck(s,other,input,at);
 assert.equal(openMaterialCheck(s,po,1).result.eligible,300000);
 assert.equal(currentMaterialCheck(s,po,1).result.eligible,0);
 assert.equal(openMaterialCheck(s,other,1).result.unallocated,0);
 assert.equal(openMaterialCheck(s,other,1).result.state,'Review needed');
 assert.equal(refreshMaterialCheck(s,other,{...input,lots:[{...lot,id:'OTHER-LOT'}]}).result.state,'Practice coverage recorded');
 saveMaterialCheck(s,other,{...input,lots:[{...lot,id:'OTHER-LOT'}]},'2026-12-08T00:01:00Z');
 assert.equal(currentMaterialCheck(s,po,1).result.eligible,300000);
 assert.equal(currentMaterialCheck(s,other,1),null);
});
test('downstream material card redacts references and cannot approve material or change a plan',async()=>{
 const {saveMaterialCheck}=await import('./checked-copies.mjs');
 const {materialForWorkflow}=await import('./to-workflow.mjs');
 const m=new Map(),s={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};
 const pk={sourceCheckId:po.sourceCheckId,version:1},at='2026-12-08T00:00:00Z';
 saveMaterialCheck(s,po,input,at);
 const first=materialForWorkflow(s,po,pk);
 assert.equal(first.currentQaCoverage,300000);
 assert.equal(first.applyToPlan,false);assert.equal(first.applyToReadiness,false);assert.equal(first.materialsReleased,false);
 assert.doesNotMatch(JSON.stringify(first),/QA-2|USAGE-2|DYE-01/);
 saveMaterialCheck(s,{...po,orderId:'OTHER',sourceCheckId:'other'},input,at);
 const second=materialForWorkflow(s,po,pk);
 assert.equal(second.currentQaCoverage,0);assert.equal(second.otherLocalClaim,true);
 assert.equal(materialForWorkflow(s,{...po,sourceCheckId:'different'},pk).version,undefined);
});
