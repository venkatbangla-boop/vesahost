import {releaseLocal,releaseSession,onReleaseStorage} from "../release-store.mjs";
import {showTechReference,techPackKey} from '../tech/reference.mjs';
import {transferKey} from '../order/practice.mjs';
import {manualHandoffKey,readManualHandoff} from '../order/manual-handoff.mjs';
import {sampleKinds,nextSampleEvents} from './checked.mjs';
import {sampleLedgerKey,newSample,addSampleEvent,samplesForPo,openSample,previewSampleReport,freezeSampleReport,listSampleReports,openSampleReport} from './sample-ledger.mjs';

const el=id=>document.getElementById(id);
const node=(tag,value='')=>Object.assign(document.createElement(tag),{textContent:String(value)});
const time=id=>el(id).value+'Z';
const pretty=t=>t.replace('T',' ').replace('Z',' UTC');
let candidate=null,basis=null,current=null,preview=null,rendered=null,saving=false,eventDirty=false;
try{candidate=JSON.parse(releaseSession.getItem(transferKey)??'null');}catch{}
function refreshTech(){showTechReference(releaseLocal,guard(),el('variant'),el('tech-context'));}
function guard(){
 const po=candidate?.kind==='manual-po'?readManualHandoff(releaseLocal,candidate.sourceCheckId):null;
 if(!po&&basis){current=preview=rendered=null;el('work').hidden=true;el('report').hidden=true;el('notice').textContent='These samples belong to an earlier checked PO. Open Sampling from the current PO.';}
 return po;
}
function hideReport(){preview=rendered=null;el('report').hidden=true;}
function showSample(po,id,updateCutoffs=true){
 current=id?openSample(releaseLocal,po,id):null;
 const select=el('kind-event');select.replaceChildren();
 el('existing').hidden=!current;
 if(!current)return;
 const s=current.sample,last=current.events.at(-1);
 for(const [control,route] of [['show-plan','../tna/'],['show-ppm','../ppm/']]){
  const link=el(control);link.hidden=false;link.href=route+'?'+new URLSearchParams({sample:current.id,from:po.sourceCheckId,sampleEvent:last.id});
 }
 el('sample-summary').textContent=[s.kind,'Spec '+s.specRevision,s.variant.style,s.variant.colour,s.variant.size,last.state].join(' · ');
 const next=nextSampleEvents(last.state);
 select.append(...next.map(value=>new Option(value)));
 el('event').hidden=!next.length;
 el('next').textContent=next.length?'Next: '+next.join(' or ')+'.':'This sample is closed. For a resubmission, use the new physical sample ID.';
 if(updateCutoffs){el('cutoff').value=last.occurred.slice(0,-1);el('known-through').value=last.known.slice(0,-1);}
 eventDirty=false;
}
function lists(po,id=null,version=null){
 const items=samplesForPo(releaseLocal,po),history=listSampleReports(releaseLocal,po);
 const sampleMenu=el('samples'),reportMenu=el('saved');
 const prior=id??sampleMenu.value;
 sampleMenu.replaceChildren(...items.map(s=>new Option(s.sampleId+' · '+s.kind+' · '+s.specRevision,s.id)));
 if(items.some(x=>x.id===prior))sampleMenu.value=prior;
 el('sample-picker').hidden=!items.length;
 reportMenu.replaceChildren(...history.map(x=>new Option('Report '+x.version+' · '+x.name,x.version)));
 if(history.length)reportMenu.value=String(version??history.at(-1).version);
 el('history').hidden=!history.length;
 showSample(po,sampleMenu.value);
}
function render(po,r,version=null){
 if(version){el('cutoff').value=r.effective.slice(0,-1);el('known-through').value=r.known.slice(0,-1);}
 const s=r.sample;
 el('report-scope').textContent=[po.orderId,po.revision,po.site,s.sampleId,s.kind,'Spec '+s.specRevision,s.variant.style,s.variant.colour,s.variant.size].join(' · ');
 el('report-version').textContent=version?'Frozen report '+version:'Unsaved report';
 el('report-cutoffs').textContent='Events through '+pretty(r.effective)+' · Known through '+pretty(r.known);
 el('status').textContent=r.state;
 el('events').replaceChildren(...r.rows.map(e=>{
  const li=node('li',e.state);li.append(node('span','Happened '+pretty(e.occurred)+' · Known '+pretty(e.known)));return li;
 }));
 rendered={version};el('freeze').hidden=!!version;el('print').hidden=!version;el('report').hidden=false;el('title').focus();
}
async function save(fn){
 if(saving)return;saving=true;el('notice').textContent='';
 try{
  if(!navigator.locks)throw Error('Use a browser that can save sample events safely.');
  await navigator.locks.request('vesa-sampling-'+basis.sourceCheckId,()=>{const po=guard();if(po)fn(po);});
 }catch(error){el('notice').textContent=error.message;}
 finally{saving=false;}
}
basis=guard();
if(basis){
 el('scope').textContent=[basis.orderId,basis.revision,basis.site].join(' · ');
 el('variant').append(new Option('Choose a checked variant',''),...basis.rows.map((r,i)=>new Option([r.style,r.colour,r.size].join(' / '),i)));
 el('kind').append(...sampleKinds.map(t=>new Option(t)));
 el('work').hidden=false;
 try{lists(basis);el('new').open=!current;}catch(error){el('notice').textContent=error.message;}
}
el('samples').addEventListener('change',()=>{const po=guard();if(po){hideReport();el('event').reset();showSample(po,el('samples').value);}});
el('request').addEventListener('submit',event=>{
 event.preventDefault();
 const input={sampleId:el('sample-id').value.trim(),specRevision:el('spec').value.trim(),variant:basis.rows[Number(el('variant').value)],kind:el('kind').value};
 const record={id:crypto.randomUUID(),eventId:crypto.randomUUID(),occurred:time('req-at'),known:time('req-known'),source:el('req-ref').value.trim()};
 save(po=>{
  const id=newSample(releaseLocal,po,input,record);hideReport();el('request').reset();refreshTech();el('new').open=false;
  lists(po,id);el('notice').textContent='Sample request saved on this device. Nothing sent.';
 });
});
el('event').addEventListener('input',()=>{eventDirty=true;});
el('event').addEventListener('submit',event=>{
 event.preventDefault();if(!current)return;
 const id=current.id,expected=current.events.at(-1).id;
 const item={id:crypto.randomUUID(),state:el('kind-event').value,occurred:time('event-at'),known:time('event-known'),source:el('event-ref').value.trim()};
 save(po=>{
  addSampleEvent(releaseLocal,po,id,item,expected);hideReport();el('event').reset();lists(po,id);
  el('notice').textContent='Sample event saved. No production release.';
 });
});
el('review').addEventListener('input',hideReport);
el('review').addEventListener('submit',event=>{
 event.preventDefault();hideReport();const po=guard();if(!po||!current)return;
 try{
  el('notice').textContent='';const id=current.id,cutoffs={effective:time('cutoff'),known:time('known-through')};
  const eventCount=openSample(releaseLocal,po,id).events.length;
  const report=previewSampleReport(releaseLocal,po,id,{...cutoffs,limit:eventCount});preview={id,cutoffs,eventCount};
  render(po,report);
 }catch(error){el('notice').textContent=error.message;}
});
el('freeze').addEventListener('click',()=>{
 if(!preview)return;const snap=preview;
 save(po=>{
  if(preview!==snap)return;
  const version=freezeSampleReport(releaseLocal,po,snap.id,snap.cutoffs,snap.eventCount);
  const copy=openSampleReport(releaseLocal,po,version);preview=null;
  lists(po,snap.id,version);render(po,copy.report,version);
  el('notice').textContent='Report '+version+' frozen on this device.';
 });
});
el('open-saved').addEventListener('click',()=>{
 const po=guard();if(!po)return;
 try{
  const copy=openSampleReport(releaseLocal,po,Number(el('saved').value));
  preview=null;el('notice').textContent='';el('samples').value=copy.id;showSample(po,copy.id,false);render(po,copy.report,copy.version);
 }catch(error){el('notice').textContent=error.message;}
});
function printable(){return guard()&&rendered?.version&&!el('report').hidden;}
el('print').addEventListener('click',()=>{if(printable())window.print();});
window.addEventListener('beforeprint',()=>{if(!printable())el('report').hidden=true;});
el('variant').addEventListener('change',refreshTech);
window.addEventListener('pageshow',refreshTech);
onReleaseStorage(event=>{
 if(basis&&[manualHandoffKey,techPackKey(basis),null].includes(event.key))refreshTech();
 if(basis&&event.key===sampleLedgerKey(basis)){
  const po=guard();if(!po)return;
  if(preview){hideReport();el('notice').textContent='Sample history changed. Review again before freezing.';}
  if(!eventDirty)try{lists(po);}catch(error){el('notice').textContent=error.message;}
 }
});
