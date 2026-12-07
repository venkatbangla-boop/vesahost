import {test} from 'node:test';
import assert from 'node:assert/strict';
import {compareOrder, compareAcknowledgment, factoryQuantities} from './order.mjs';

const row=(size,quantity)=>({style:'Practice tee',colour:'Navy',size,quantity});
const expected=[row('M',30),row('L',30)];
test('equal totals cannot cancel variant differences',()=>{
  assert.deepEqual(compareOrder(expected,[row('M',35),row('L',25)]).differences.map(x=>x.difference),[5,-5]);
});
test('full variant union includes units not in the original',()=>{
  assert.deepEqual(compareOrder(expected,[row('M',30),row('XL',30)]).differences.map(x=>[x.size,x.difference]),[['L',-30],['XL',30]]);
});
test('identity, site and full quantities all bind the acknowledgment',()=>{
  const order={orderId:'PRACTICE-01',revision:'R2',site:'Practice factory',rows:expected};
  assert.equal(compareAcknowledgment(order,{...order,revision:'R1'}),'Out of date or different scope');
  assert.equal(compareAcknowledgment(order,{...order,site:'Another site'}),'Out of date or different scope');
  assert.equal(compareAcknowledgment(order,{...order,rows:[row('M',35),row('L',25)]}),'Out of date or different scope');
  assert.equal(compareAcknowledgment(order,order),'Matching reference only');
});
test('factory rows omit unrelated fields and preserve the source',()=>{
  const privateRow=Object.freeze({...row('M',30),unitFob:2.5,commission:6,note:'Private'});
  assert.deepEqual(factoryQuantities([privateRow]),[row('M',30)]);
  assert.equal(privateRow.note,'Private');
});
test('missing or invalid entries are never a pass',()=>{
  assert.equal(compareOrder([],[]).status,'Needs information');
  assert.throws(()=>compareOrder(expected,[row('M',-1)]),TypeError);
  assert.throws(()=>compareOrder(expected,[row('M',1.1)]),TypeError);
});
