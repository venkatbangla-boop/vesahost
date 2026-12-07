import {test} from 'node:test';
import assert from 'node:assert/strict';
import {storedZip,openZip} from './zip.mjs';
test('reopens one bounded ZIP part and verifies integrity',async()=>{
 const file=storedZip([['xl/worksheet.xml','Practice rows']]);
 const zip=openZip(file);
 assert.deepEqual(zip.names,['xl/worksheet.xml']);
 assert.equal(await zip.read('xl/worksheet.xml'),'Practice rows');
 const corrupt=file.slice();corrupt[30+'xl/worksheet.xml'.length]^=1;
 await assert.rejects(()=>openZip(corrupt).read('xl/worksheet.xml'),/integrity/);
});
test('short non-workbook and empty directory are not accepted',()=>{
 assert.throws(()=>openZip(new Uint8Array(5)),TypeError);
 assert.throws(()=>storedZip([]),TypeError);
});
