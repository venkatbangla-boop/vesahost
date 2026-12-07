import {test} from 'node:test';
import assert from 'node:assert/strict';
import {buildMinutes,reviewMinutes,blankAmendment,saveMinutes,listMinutes} from './minutes.mjs';
const basis={practice:true,orderId:'PRACTICE-01',revision:'R2',site:'Practice factory',sourceCheckId:'copy-1',quantity:60};
const input={basis,active:basis,at:'2026-12-07T10:00:00Z',recorded:'GO',criteria:{sample:'Pending',materials:'Passed in practice',measurements:'Passed in practice',safety:'Passed in practice'}};
class Memory extends Map{get length(){return this.size;}key(i){return [...this.keys()][i];}getItem(k){return this.get(k)??null;}setItem(k,v){this.set(k,v);}}
test('parent is immutable; amendment starts with no inherited sign-off',()=>{
 const storage=new Memory(), parent=buildMinutes({...input,id:'one'});
 saveMinutes(storage,parent);
 const child=buildMinutes({...input,...blankAmendment(),id:'two',parent});
 saveMinutes(storage,child);
 assert.equal(child.revision,2);assert.equal(child.parentId,'one');assert.equal(child.recorded,'Not recorded');
 assert.equal(listMinutes(storage,basis).find(x=>x.id==='one').recorded,'GO');
 assert.throws(()=>saveMinutes(storage,{...parent,recorded:'HOLD'}),Error);
 assert.equal(reviewMinutes(parent,basis).readiness,'HOLD');
});
test('other practice scope is not listed, and recovered references do not grant release',()=>{
 const storage=new Memory(), saved=buildMinutes({...input,id:'one'});
 saveMinutes(storage,saved);
 assert.equal(listMinutes(storage,{...basis,sourceCheckId:'copy-2'}).length,0);
 assert.equal(reviewMinutes(saved,{...basis,revision:'R3'}).readiness,'HOLD');
 assert.equal(reviewMinutes(saved,basis).release,'Not authorised');
});
test('an expired limit on saved minutes keeps the recorded decision but returns current HOLD',()=>{
 const all=Object.fromEntries(Object.keys(input.criteria).map(key=>[key,'Passed in practice']));
 const item=buildMinutes({...input,id:'conditional',recorded:'Conditional GO',criteria:all,quantity:40,
  condition:{limit:40,by:'Synthetic lead',reason:'Exact scope',expires:'2026-12-07T12:00:00Z'}});
 assert.equal(reviewMinutes(item,basis).readiness,'Conditional in practice');
 const later=reviewMinutes(item,basis,{asOf:'2026-12-07T12:00:00Z'});
 assert.equal(later.recorded,'Conditional GO');
 assert.equal(later.readiness,'HOLD');
 assert.equal(later.release,'Not authorised');
 assert.equal(item.recorded,'Conditional GO');
});
test('signer is separate from approval and an amendment cannot move to a different lot',()=>{
 const parent=buildMinutes({...input,id:'one-lot',lot:'Navy 08',signer:'Practice merchandiser'});
 assert.equal(parent.signer,'Practice merchandiser');
 assert.equal(reviewMinutes(parent,basis).readiness,'HOLD');
 assert.throws(()=>buildMinutes({...input,id:'different-lot',parent,lot:'Navy 09'}),/original lot/);
 const amendment=buildMinutes({...input,...blankAmendment(),id:'same-lot',parent,lot:'Navy 08'});
 assert.equal(amendment.signer,'');assert.equal(amendment.lot,'Navy 08');
});
