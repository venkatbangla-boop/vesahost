import {test} from 'node:test';
import assert from 'node:assert/strict';
import {freezeCheck,makePlanningReference} from './snapshot.mjs';
import {practiceOrder,practiceRow} from './practice.mjs';
import {writeCheckedBackup,readCheckedBackup} from './backup.mjs';
const r2=practiceOrder(),r3={...r2,revision:'R3',rows:[practiceRow('M',35),practiceRow('L',25)]};
const saved=freezeCheck(r2,r2.rows,{id:'practice-backup',checkedAt:'2026-12-07T00:00:00Z'});
test('saved backup preserves scope and does not imply approval; later revision remains stale',()=>{
 const imported=readCheckedBackup(writeCheckedBackup({...saved,buyerPrice:123,note:'Private marker'}));
 assert.deepEqual(imported,saved);
 assert.equal(makePlanningReference(imported,r3).reference,null);
});
test('foreign order, tampered source, and unknown file version are rejected',()=>{
 const file=JSON.parse(writeCheckedBackup(saved));
 for(const variant of [{...file,version:2},{...file,copy:{...saved,orderId:'OTHER'}},{...file,copy:{...saved,original:r3.rows}}]){
  assert.throws(()=>readCheckedBackup(JSON.stringify(variant)));
 }
});
