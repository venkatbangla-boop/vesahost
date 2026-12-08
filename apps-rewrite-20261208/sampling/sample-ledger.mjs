import {checkedSample,sampleEvent,sampleReport} from './checked.mjs';
const scope=['orderId','revision','site','sourceCheckId'];
const scopeData=po=>Object.fromEntries(scope.map(k=>[k,po[k]]));
export const sampleLedgerKey=po=>'vesa.rewrite.sampling.ledger.v1:'+po.sourceCheckId;
const validId=x=>typeof x==='string'&&/^[a-zA-Z0-9-]{1,80}$/.test(x);
const norm=s=>s.trim().toLowerCase();
function read(storage,po){
 const saved=JSON.parse(storage.getItem(sampleLedgerKey(po))??'null');
 if(saved===null)return {scope:scopeData(po),samples:[],reports:[]};
 if(scope.some(k=>saved.scope?.[k]!==po[k])||!Array.isArray(saved.samples)||saved.samples.length>100||!Array.isArray(saved.reports)||saved.reports.length>100)throw Error('Saved samples do not match this checked PO.');
 const knownIds=new Set(),physicalIds=new Set();
 for(const r of saved.samples){
  if(!validId(r?.id)||knownIds.has(r.id)||!Array.isArray(r.events)||!r.events.length||r.events.length>10)throw Error('Check the saved sample record.');
  const sample=checkedSample(po,r.sample);
  if(physicalIds.has(norm(sample.sampleId)))throw Error('The same physical sample was recorded twice.');
  physicalIds.add(norm(sample.sampleId));knownIds.add(r.id);
  const ran=[];
  for(const e of r.events){
   if(!validId(e.id)||knownIds.has(e.id))throw Error('Check the saved sample event.');
   knownIds.add(e.id);ran.push({...sampleEvent(e,ran),id:e.id});
  }
 }
 for(const [i,report] of saved.reports.entries())if(report.version!==i+1||!saved.samples.some(r=>r.id===report.sample))throw Error('Check the saved report references.');
 return saved;
}
const write=(storage,po,saved)=>storage.setItem(sampleLedgerKey(po),JSON.stringify(saved));
const selected=(saved,id)=>{const r=saved.samples.find(x=>x.id===id);if(!r)throw Error('Open a saved sample for this checked PO.');return r;};
const idUsed=(saved,id)=>saved.samples.some(x=>x.id===id||x.events.some(e=>e.id===id));
export function newSample(storage,po,input,entry){
 const saved=read(storage,po),sample=checkedSample(po,input);
 if(!validId(entry.id)||!validId(entry.eventId)||entry.id===entry.eventId||[entry.id,entry.eventId].some(id=>idUsed(saved,id)))throw Error('Create a new sample request with a unique reference.');
 if(saved.samples.length>=100)throw Error('This PO has reached 100 saved samples.');
 if(saved.samples.some(r=>norm(r.sample.sampleId)===norm(sample.sampleId)))throw Error('This physical sample is already recorded. A resubmission needs a new ID.');
 const first={...sampleEvent({...entry,state:'Request recorded'},[]),id:entry.eventId};
 saved.samples.push({id:entry.id,sample,events:[first]});write(storage,po,saved);return entry.id;
}
export function addSampleEvent(storage,po,sampleId,entry,expectedLast){
 const saved=read(storage,po),record=selected(saved,sampleId);
 if(!validId(entry.id))throw Error('Create a new sample event reference.');
 const duplicate=record.events.find(e=>e.id===entry.id);
 if(duplicate){
  if(['state','occurred','known','source'].every(k=>entry[k]===duplicate[k]))return duplicate.id;
  throw Error('This event reference already has different details.');
 }
 if(idUsed(saved,entry.id)||record.events.at(-1).id!==expectedLast)throw Error('Sample history changed. Open the current record before adding an event.');
 if(record.events.length>=10)throw Error('This sample has reached ten saved events.');
 const next={...sampleEvent(entry,record.events),id:entry.id};
 record.events.push(next);write(storage,po,saved);return next.id;
}
export function samplesForPo(storage,po){
 return read(storage,po).samples.map(({id,sample})=>({id,...sample}));
}
export function openSample(storage,po,id){
 const r=selected(read(storage,po),id);
 return {id:r.id,sample:checkedSample(po,r.sample),events:r.events.map(({id,state,occurred,known})=>({id,state,occurred,known}))};
}
export function previewSampleReport(storage,po,id,cutoffs){
 const r=selected(read(storage,po),id);
 return sampleReport(checkedSample(po,r.sample),r.events,cutoffs);
}
export function freezeSampleReport(storage,po,id,cutoffs,expectedEvents=null){
 const saved=read(storage,po),r=selected(saved,id);
 if(expectedEvents!==null&&r.events.length!==expectedEvents)throw Error('Sample history changed. Review again before freezing.');
 if(saved.reports.length>=100)throw Error('This PO has reached 100 saved sample reports.');
 const snapshot={effective:cutoffs.effective,known:cutoffs.known,limit:r.events.length};
 sampleReport(checkedSample(po,r.sample),r.events,snapshot);
 const version=saved.reports.length+1;
 saved.reports.push({version,sample:id,...snapshot});write(storage,po,saved);return version;
}
export function listSampleReports(storage,po){
 const saved=read(storage,po);return saved.reports.map(r=>({version:r.version,id:r.sample,name:selected(saved,r.sample).sample.sampleId,effective:r.effective,known:r.known}));
}
export function openSampleReport(storage,po,version){
 const saved=read(storage,po),copy=saved.reports.find(r=>r.version===version);
 if(!copy)throw Error('Open a saved report from the current checked PO.');
 const r=selected(saved,copy.sample);
 return {version,id:r.id,report:sampleReport(checkedSample(po,r.sample),r.events,copy)};
}
