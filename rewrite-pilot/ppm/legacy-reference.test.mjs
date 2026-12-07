import test from 'node:test';
import assert from 'node:assert/strict';
import {readLegacyReference} from './legacy-reference.mjs';
const source={format:'VESA-PPM',schema:2,record:{training:true,version:'5.0.0',id:'PPM-SYNTH-A',updatedAt:'2026-12-07T11:00:00+06:00',meta:{po:'DEMO-1',style:'TEE',orderQty:'60'},statuses:{},release:{decision:'GO'},meetingMinutes:{notes:'NOT-FOR-PREVIEW'}}};
test('preview projects only safe reference fields; no historic decision or note',()=>{
 assert.deepEqual(readLegacyReference(JSON.stringify(source)),{po:'DEMO-1',style:'TEE',quantity:'60',saved:'2026-12-07'});
});
test('bad files and non-practice copies are refused without a partial preview',()=>{
 for(const entry of [{...source,schema:3},{...source,record:{...source.record,training:false}},{...source,record:{...source.record,id:['PPM-ID']}},{...source,record:{...source.record,meta:{...source.record.meta,po:{}}}}]){
  assert.throws(()=>readLegacyReference(JSON.stringify(entry)));
 }
});
