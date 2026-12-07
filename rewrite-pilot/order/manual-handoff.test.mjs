import {test} from 'node:test';
import assert from 'node:assert/strict';
import {checkManualOrder} from './manual.mjs';
import {manualHandoffKey,publishManualHandoff,readManualHandoff} from './manual-handoff.mjs';
const mem=()=>{const map=new Map();return {getItem:key=>map.get(key),setItem:(key,value)=>map.set(key,value)};};
const data=()=>({input:{orderId:'TRY-PO-02',revision:'R1',site:'Practice Site B'},
 lines:[{style:'Polo',colour:'White',size:'M',original:30,entered:30},{style:'Polo',colour:'White',size:'L',original:20,entered:20},{style:'Tee',colour:'Navy',size:'L',original:0,entered:0}]});
const copy=(d,id='check-A')=>checkManualOrder(d.input,d.lines,{id,checkedAt:'2026-12-07T00:00:00Z'}).copy;
test('publishes only matched checked drafts and reads the exact current check',()=>{
 const d=data(), store=mem();
 assert.equal(readManualHandoff(store,'check-A'),null);
 const r=publishManualHandoff(store,d,copy(d));
 assert.equal(r.practice,true);
 assert.deepEqual(readManualHandoff(store,'check-A'),r);
 assert.equal(readManualHandoff(store,'check-B'),null);
 d.lines[0].entered=29;
 assert.throws(()=>publishManualHandoff(store,d,copy(d)),/Resolve/);
 assert.deepEqual(readManualHandoff(store,'check-A'),r);
});
test('manual edits, including removal of a zero-size row, require a new check',()=>{
 const d=data(), checked=copy(d), store=mem();
 for(const change of [x=>x.input.site='Site C',x=>x.input.revision='R2',x=>x.lines.pop(),x=>{x.lines[0].original=40;x.lines[0].entered=40;}]) {
  const changed=data();change(changed);
  assert.throws(()=>publishManualHandoff(store,changed,checked),/draft changed/);
 }
 assert.equal(store.getItem(manualHandoffKey),undefined);
});
test('replacing a same-revision scope invalidates the previous check; malformed storage fails closed',()=>{
 const store=mem(), d=data();
 publishManualHandoff(store,d,copy(d));
 d.input.site='Practice Site C';
 publishManualHandoff(store,d,copy(d,'check-B'));
 assert.equal(readManualHandoff(store,'check-A'),null);
 assert.equal(readManualHandoff(store,'check-B').site,'Practice Site C');
 const raw=JSON.parse(store.getItem(manualHandoffKey));
 raw.data.lines[0].size='XL';
 store.setItem(manualHandoffKey,JSON.stringify(raw));
 assert.equal(readManualHandoff(store,'check-B'),null);
 store.setItem(manualHandoffKey,'{');
 assert.equal(readManualHandoff(store,'check-B'),null);
});
