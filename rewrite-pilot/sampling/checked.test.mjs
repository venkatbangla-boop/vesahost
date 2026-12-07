import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newSample,addSampleEvent,openSample,previewSampleReport,freezeSampleReport,openSampleReport} from './sample-ledger.mjs';
const dates=(day,h='12:00')=>'2026-10-'+day+'T'+h+'Z';
const variant={style:'Polo',colour:'Navy',size:'M'};
const po={practice:true,orderId:'X',revision:'R1',site:'North',sourceCheckId:'po-r1',rows:[{...variant,quantity:1000}]};
const sample={variant,sampleId:'SAMPLE-1',specRevision:'V1',kind:'Pre-production'};
const event=(id,state,occurred,known=occurred)=>({id,state,occurred,known,source:'PRIVATE-'+id});
function setup(){
 const m=new Map(),store={getItem:k=>m.get(k),setItem:(k,v)=>m.set(k,v)};
 newSample(store,po,sample,{...event('e1','Request recorded',dates(10)),id:'s1',eventId:'e1'});
 addSampleEvent(store,po,'s1',event('e2','Dispatched',dates(11)),'e1');
 addSampleEvent(store,po,'s1',event('e3','Received',dates(13)),'e2');
 return store;
}
test('approval before receipt and ambiguous same-minute ordering are rejected',()=>{
 const s=setup();
 assert.throws(()=>addSampleEvent(s,po,'s1',event('e4','Sample approved in practice',dates(12),dates(13)),'e3'),/after the earlier event/);
 assert.throws(()=>addSampleEvent(s,po,'s1',event('e4','Sample approved in practice',dates(13)),'e3'),/after the earlier event/);
 assert.throws(()=>addSampleEvent(s,po,'s1',event('e4','Sample approved in practice',dates(15),dates(14)),'e3'),/known before/);
});
test('event cutoff and known cutoff are independent; source not projected',()=>{
 const s=setup();addSampleEvent(s,po,'s1',event('e4','Sample approved in practice',dates(15),dates(16)),'e3');
 assert.equal(previewSampleReport(s,po,'s1',{effective:dates(14),known:dates(18)}).state,'Received');
 assert.equal(previewSampleReport(s,po,'s1',{effective:dates(16),known:dates(15)}).state,'Received');
 const report=previewSampleReport(s,po,'s1',{effective:dates(16),known:dates(18)});
 assert.equal(report.state,'Sample approved in practice');assert.equal(report.buyerApproved,false);assert.equal(report.productionReleased,false);
 assert.doesNotMatch(JSON.stringify(report),/PRIVATE/);
});
test('frozen report does not inherit a withdrawal or resubmission',()=>{
 const s=setup();addSampleEvent(s,po,'s1',event('e4','Sample approved in practice',dates(15)),'e3');
 const ver=freezeSampleReport(s,po,'s1',{effective:dates(21),known:dates(21)});
 addSampleEvent(s,po,'s1',event('e5','Approval withdrawn',dates(16)),'e4');
 assert.equal(openSampleReport(s,po,ver).report.state,'Sample approved in practice');
 assert.throws(()=>freezeSampleReport(s,po,'s1',{effective:dates(21),known:dates(21)},4),/history changed/);
 assert.equal(previewSampleReport(s,po,'s1',{effective:dates(21),known:dates(21)}).state,'Approval withdrawn');
 newSample(s,po,{...sample,sampleId:'SAMPLE-2',specRevision:'V2'},{...event('e6','Request recorded',dates(17)),id:'s2',eventId:'e6'});
 assert.equal(openSample(s,po,'s2').events.length,1);
 assert.throws(()=>openSample(s,{...po,site:'SOUTH'},'s2'),/do not match/);
 assert.throws(()=>newSample(s,po,{...sample,sampleId:'sample-2'},{...event('e7','Request recorded',dates(18)),id:'s3',eventId:'e7'}),/already recorded/);
});
test('duplicate exact event is idempotent and stale writer cannot append',()=>{
 const s=setup(),approval=event('e4','Sample approved in practice',dates(15));
 assert.equal(addSampleEvent(s,po,'s1',approval,'e3'),'e4');assert.equal(addSampleEvent(s,po,'s1',approval,'e3'),'e4');
 assert.equal(openSample(s,po,'s1').events.length,4);
 assert.throws(()=>addSampleEvent(s,po,'s1',event('e5','Approval withdrawn',dates(16)),'e3'),/history changed/);
});
test('current downstream sample context follows withdrawal; resubmission withholds the old approval',async()=>{
 const {sampleForWorkflow}=await import('./to-workflow.mjs');
 const s=setup();const ref={sourceCheckId:po.sourceCheckId,id:'s1',event:'e4'};
 addSampleEvent(s,po,'s1',event('e4','Sample approved in practice',dates(15),dates(16)),'e3');
 assert.equal(sampleForWorkflow(s,po,ref,dates(15)).state,'Received');
 const approved=sampleForWorkflow(s,po,ref,dates(16));
 assert.equal(approved.state,'Sample approved in practice');assert.equal(approved.buyerApproved,false);
 assert.equal(approved.applyToMeeting,false);assert.doesNotMatch(JSON.stringify(approved),/PRIVATE/);
 addSampleEvent(s,po,'s1',event('e5','Approval withdrawn',dates(17)),'e4');
 const withdrawn=sampleForWorkflow(s,po,ref,dates(17));
 assert.equal(withdrawn.state,'Approval withdrawn');assert.equal(withdrawn.newerEvidence,true);
 newSample(s,po,{...sample,sampleId:'SAMPLE-2',specRevision:'V2'},{...event('e6','Request recorded',dates(18)),id:'s2',eventId:'e6'});
 assert.match(sampleForWorkflow(s,po,ref,dates(20)).state,/newer physical sample/);
 const current=sampleForWorkflow(s,po,{...ref,id:'s2',event:'e6'},dates(20));
 assert.equal(current.state,'Request recorded');assert.equal(current.productionReleased,false);
 assert.match(sampleForWorkflow(s,{...po,sourceCheckId:'new'},ref,dates(20)).state,/current checked PO/);
});
