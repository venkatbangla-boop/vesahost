import test from 'node:test';
import assert from 'node:assert/strict';
import {allocateRatios} from './ratio.mjs';
const row={style:'Practice tee',colour:'Navy',original:1200,extra:300,proposed:1500,ratio:'2-4-4-2'};
test('mapped ratio preserves original and proposal as separate numbers',()=>{
 assert.deepEqual(allocateRatios([row],['S','M','L','XL']).map(x=>[x.original,x.proposed]),[[200,250],[400,500],[400,500],[200,250]]);
});
test('missing, duplicate or nonintegral size mapping is withheld without rounding',()=>{
 assert.throws(()=>allocateRatios([row],['','M','L','XL']),/different size names/);
 assert.throws(()=>allocateRatios([row],['M','m','L','XL']),/different size names/);
 assert.throws(()=>allocateRatios([{...row,extra:301,proposed:1501}],['S','M','L','XL']),/whole pieces/);
});
