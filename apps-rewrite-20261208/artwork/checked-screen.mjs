import {releaseLocal,releaseSession,onReleaseStorage} from "../release-store.mjs";
import {transferKey} from '../order/practice.mjs';
import {manualHandoffKey,readManualHandoff} from '../order/manual-handoff.mjs';
import {artworkKey,evidenceKinds,saveArtwork,openArtwork,listArtwork,listArtworkReports,addArtworkEvidence,previewArtwork,freezeArtworkReport,openArtworkReport,artworkRows} from './checked.mjs';
import {artworkWorkbook} from './checked-workbook.mjs';
const el=id=>document.getElementById(id),val=id=>el(id).value.trim(),time=id=>val(id)+'Z';
const node=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:String(text)});
let pointer=null,basis=null,board=null,pending=null,copy=null;
try{pointer=JSON.parse(releaseSession.getItem(transferKey)??'null');}catch{}
function reset(){pending=copy=null;el('summary').replaceChildren();el('report').hidden=true;}
function guard(){
 const po=pointer?.kind==='manual-po'?readManualHandoff(releaseLocal,pointer.sourceCheckId):null;
 if(!po&&basis){board=null;reset();el('work').hidden=true;el('notice').textContent='Artwork is for an earlier checked PO. Open it from the current PO.';}
 return po;
}
function lists(po,version=null,report=null){
 const prior=version??Number(val('boards')),boards=listArtwork(releaseLocal,po),copies=listArtworkReports(releaseLocal,po);
 el('boards').replaceChildren(...boards.map(b=>new Option(b.scope.artworkRevision+' · '+b.scope.style+' / '+b.scope.colour+' / '+b.scope.size,b.version)));
 if(boards.some(b=>b.version===prior))el('boards').value=String(prior);
 el('copies').replaceChildren(...copies.map(r=>new Option('Report '+r.version+' · '+r.revision,r.version)));
 if(copies.length)el('copies').value=String(report??copies.at(-1).version);
 el('existing').hidden=!boards.length;el('history').hidden=!copies.length;
 if(boards.length){
  board=openArtwork(releaseLocal,po,Number(val('boards')));
  el('current').textContent=[board.scope.buyer,board.scope.artworkRevision,board.code,board.events.length+' evidence events'].join(' · ');
 }else board=null;
}
function render(report,id=null){
 el('summary').replaceChildren(...artworkRows(report).map(([k,v])=>{const row=node('div');row.append(node('dt',k),node('dd',v));return row;}));
 el('report-state').textContent=id?'Saved historical review '+id:'Unsaved review';
 el('freeze').hidden=!!id;el('print').hidden=el('excel').hidden=!id;el('report').hidden=false;el('report-title').focus();
}
async function save(fn){
 el('notice').textContent='';
 try{
  if(!navigator.locks)throw Error('This browser cannot save evidence safely.');
  await navigator.locks.request('vesa-artwork-'+basis.sourceCheckId,()=>{const po=guard();if(po)fn(po);});
 }catch(e){el('notice').textContent=e.message;}
}
basis=guard();
if(basis){
 el('scope').textContent=[basis.orderId,basis.revision,basis.site].join(' · ');
 el('variant').append(new Option('Choose a checked variant',''),...basis.rows.map((r,i)=>new Option([r.style,r.colour,r.size].join(' / '),i)));
 el('kind').append(...evidenceKinds.map(n=>new Option(n)));el('work').hidden=false;
 try{lists(basis);el('new').open=!board;}catch(e){el('notice').textContent=e.message;}
}
el('new-form').addEventListener('submit',e=>{
 e.preventDefault();
 const input={buyer:val('buyer'),revision:val('revision'),variant:basis.rows[Number(val('variant'))],code:val('code')};
 save(po=>{const v=saveArtwork(releaseLocal,po,input);reset();lists(po,v);el('new-form').reset();el('new').open=false;el('notice').textContent='Artwork revision saved; no print approval.';});
});
el('boards').addEventListener('change',()=>{const po=guard();if(po){reset();lists(po);el('event').reset();}});
el('event').addEventListener('submit',e=>{
 e.preventDefault();if(!board)return;
 const input={kind:val('kind'),action:val('action'),at:time('at'),known:time('known'),source:val('reference')},v=board.version,count=board.events.length;
 save(po=>{addArtworkEvidence(releaseLocal,po,v,input,count);reset();lists(po,v);el('event').reset();el('notice').textContent='Practice evidence saved; no print approval.';});
});
el('review').addEventListener('input',reset);
el('review').addEventListener('submit',e=>{
 e.preventDefault();const po=guard();if(!po||!board)return;reset();el('notice').textContent='';
 try{pending=previewArtwork(releaseLocal,po,board.version,time('cutoff'));render(pending);}
 catch(err){el('notice').textContent=err.message;}
});
el('freeze').addEventListener('click',()=>{
 if(!pending)return;const snapshot=pending;
 save(po=>{
  if(pending!==snapshot)return;
  const n=freezeArtworkReport(releaseLocal,po,snapshot.version,snapshot.cutoff,snapshot.eventCount);
  pending=null;copy=openArtworkReport(releaseLocal,po,n);lists(po,snapshot.version,n);render(copy.report,n);
 });
});
el('open').addEventListener('click',()=>{
 const po=guard();if(!po)return;reset();
 try{copy=openArtworkReport(releaseLocal,po,Number(val('copies')));lists(po,copy.report.version,copy.number);render(copy.report,copy.number);}
 catch(e){el('notice').textContent=e.message;}
});
const ready=()=>guard()&&copy&&!el('report').hidden;
el('print').addEventListener('click',()=>{if(ready())window.print();});
el('excel').addEventListener('click',()=>{
 if(!ready())return;const url=URL.createObjectURL(new Blob([artworkWorkbook(copy.report)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
 const a=document.createElement('a');a.href=url;a.download='VESA-practice-artwork-review.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
});
window.addEventListener('beforeprint',()=>{if(!ready())reset();});
window.addEventListener('pageshow',guard);
onReleaseStorage(e=>{
 if(!basis)return;
 if([manualHandoffKey,null].includes(e.key))guard();
 if(e.key===artworkKey(basis)){const po=guard();if(po)try{if(pending){reset();el('notice').textContent='Evidence changed. Review again before saving.';}lists(po);}catch(err){el('notice').textContent=err.message;}}
});
