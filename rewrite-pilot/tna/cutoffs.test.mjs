import {test} from 'node:test';
import assert from 'node:assert/strict';
import {cutoffTypes,reviewCutoffs} from './cutoffs.mjs';
const scope={practice:true,orderId:'TRY-PO-02',revision:'R2',site:'Practice Site B',sourceCheckId:'check-1',booking:'Booking A'};
const record=(type,at,state='Accepted',extra={})=>({type,id:type+'-'+at,state,at,knownAt:at,source:'Practice evidence',scope,...extra});
const date='2026-12-07T12:00+06:00';
const base={scope,asOf:'2026-12-07T18:00+06:00',deadlines:{gateIn:'2026-12-07T18:00+06:00',vgm:date}};
test('gate-in at cutoff does not cancel late VGM or establish departure',()=>{
 const events=[record('gateIn','2026-12-07T12:00Z'),record('vgm','2026-12-07T14:00+06:00')];
 const actual=reviewCutoffs({...base,events});
 assert.equal(actual.rows.find(x=>x.type==='gateIn').state,'Accepted on time');
 assert.equal(actual.rows.find(x=>x.type==='vgm').state,'Accepted late');
 assert.equal(actual.readiness,'Review shipment cutoffs');
 assert.equal(actual.departure,'Not verified');
});
test('reported VGM is not acceptance; historical cutoff excludes later-known evidence and old booking',()=>{
 const events=[record('vgm','2026-12-07T11:00+06:00','Reported'),record('vgm','2026-12-07T12:00+06:00','Accepted',{knownAt:'2026-12-07T19:00+06:00'}),record('vgm','2026-12-07T10:00+06:00','Accepted',{scope:{...scope,booking:'Old booking'}})];
 assert.equal(reviewCutoffs({...base,events}).rows.find(x=>x.type==='vgm').state,'Cutoff passed · acceptance unverified');
 assert.equal(reviewCutoffs({...base,events,asOf:'2026-12-07T19:00+06:00'}).rows.find(x=>x.type==='vgm').state,'Accepted on time');
});
test('unknown date, conflicts, bad input and duplicates do not become release',()=>{
 const a=record('customs',date), v=record('vgm',date);
 const result=reviewCutoffs({...base,events:[a,v,{...v,id:'conflict',state:'Rejected'}]});
 assert.equal(result.rows.find(x=>x.type==='customs').state,'Cutoff unknown');
 assert.equal(result.rows.find(x=>x.type==='vgm').state,'Conflicting evidence');
 assert.throws(()=>reviewCutoffs({...base,events:[v,v]}),/repeated/);
 assert.throws(()=>reviewCutoffs({...base,asOf:'2026-12-07T18:00'}),/time zone/);
 assert.throws(()=>reviewCutoffs({...base,events:[{...v,at:'2026-02-30T12:00+06:00'}]}),/valid/);
});
test('even all listed accepted practice cutoffs never assert departure',()=>{
 const deadlines=Object.fromEntries(Object.keys(cutoffTypes).map(key=>[key,date]));
 const events=Object.keys(cutoffTypes).map(key=>record(key,date));
 const result=reviewCutoffs({...base,deadlines,events});
 assert.equal(result.readiness,'All listed practice cutoffs met');
 assert.equal(result.departure,'Not verified');
});
