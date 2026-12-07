import {test} from 'node:test';
import assert from 'node:assert/strict';
import {factoryWorkbook,quantityTable} from './factory-xlsx.mjs';
import {crc32} from '../workbook/zip.mjs';
const scope={orderId:'PRACTICE-01',revision:'R2',practice:true};
const row=(size,quantity)=>({style:'Practice tee',colour:'Navy',size,quantity,unitFob:2.5,commission:6,note:'PRIVATE-ONLY'});
test('factory worksheet is quantity and integer-ratio only',()=>{
 const table=quantityTable([row('S',30),row('M',60),row('L',0),{...row('M',20),colour:'White'}]);
 assert.deepEqual(table.slice(1).map(r=>r.slice(-2)),[[30,1],[60,2],[0,0],[20,1]]);
 const data=factoryWorkbook([row('M',60)],scope);
 assert.equal(crc32(Uint8Array.from([49,50,51,52,53,54,55,56,57])),0xcbf43926);
 const text=new TextDecoder().decode(data);
 assert.match(text,/Practice Qty and Ratio/);assert.doesNotMatch(text,/PRIVATE|commission|Unit FOB/);
});
test('strings resembling formulas stay literal and XML is escaped',()=>{
 const text=new TextDecoder().decode(factoryWorkbook([{...row('M',60),style:'=TEST(1)<&'}],scope));
 assert.match(text,/=TEST\(1\)&lt;&amp;/);assert.doesNotMatch(text,/<f>/);
});

test('same quantities from two revisions export distinguishable visible provenance',()=>{
 const one=factoryWorkbook([row('M',60)],{...scope,revision:'R1'});
 const two=factoryWorkbook([row('M',60)],scope);
 assert.notDeepEqual(one,two);
 assert.match(new TextDecoder().decode(two),/PRACTICE-01[\s\S]*Revision[\s\S]*R2[\s\S]*Practice only/);
 assert.throws(()=>factoryWorkbook([row('M',60)]),TypeError);
});
