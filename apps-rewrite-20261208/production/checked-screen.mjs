import {releaseLocal,releaseSession,onReleaseStorage} from "../release-store.mjs";
import {transferKey} from '../order/practice.mjs';
import {manualHandoffKey,readManualHandoff} from '../order/manual-handoff.mjs';
import {reviewProductionMovement} from './checked.mjs';
import {movementHistory,movementJournalKey,recordMovement,movementCopy} from './movement-journal.mjs';
const el=id=>document.getElementById(id);
const node=(tag,value='')=>Object.assign(document.createElement(tag),{textContent:String(value)});
const allQuant={planned:'planned','cut-available':'cutAvailable','cut-sent':'cutSent','sew-opening':'sewOpening','sew-in':'sewReceived','sew-good':'sewGood',rejects:'sewRejected',held:'sewHeld'};
const number=id=>el(id).valueAsNumber;
const same=(a,b)=>['style','colour','size'].every(k=>a?.[k]===b?.[k]);
let candidate=null,basis=null,preview=null,view=null,correction=null,dirty=false,saving=false;
try{candidate=JSON.parse(releaseSession.getItem(transferKey)??'null');}catch{}
function guard(){
 const po=candidate?.kind==='manual-po'?readManualHandoff(releaseLocal,candidate.sourceCheckId):null;
 if(!po&&basis){preview=view=correction=null;el('work').hidden=true;el('report').hidden=true;el('notice').textContent='This movement belongs to an earlier checked PO. Open Production Tracker from the current PO.';}
 return po;
}
function history(po,selectId){
 try{
  const rows=movementHistory(releaseLocal,po);const select=el('saved'),prior=selectId??select.value;
  select.replaceChildren(...rows.map(r=>new Option(r.transferId+' / '+r.line+' · '+(r.current?'Current':'Earlier')+' · '+r.at.slice(0,19).replace('T',' ')+' UTC',r.id)));
  if(rows.some(r=>r.id===prior))select.value=prior;else if(rows.length)select.value=rows.at(-1).id;
  el('history').hidden=!rows.length;
 }catch(error){el('history').hidden=true;el('notice').textContent=error.message;}
}
function lockScope(isLocked){
 for(const id of ['lot','line','transfer','variant'])el(id).disabled=isLocked;
 el('new').hidden=!isLocked;
 el('mode').textContent=isLocked?'Correcting the same lot, line and transfer. The earlier observation stays saved.':'Record one transfer by PO variant and lot.';
}
function setTimestamp(prefix,value){
 const match=value.match(/^(.*?)(Z|[+-]\d{2}:\d{2})$/);
 el(prefix+'-at').value=match?.[1]??'';
 const select=el(prefix+'-zone'),zone=match?.[2]??'';
 if(zone&&![...select.options].some(opt=>opt.value===zone))select.add(new Option('UTC'+zone,zone));
 select.value=zone;
}
function keepForm(input,po){
 for(const [id,key] of [['lot','lot'],['line','line'],['transfer','transferId'],['cut-shift','cutShift'],['sew-shift','sewShift']])el(id).value=input[key];
 el('variant').value=String(po.rows.findIndex(r=>same(r,input.variant)));
 for(const [id,key] of Object.entries(allQuant))el(id).value=input[key];
 setTimestamp('cut',input.sentAt);setTimestamp('sew',input.receivedAt);el('source').value='';
}
function read(po){
 return {lot:el('lot').value.trim(),line:el('line').value.trim(),transferId:el('transfer').value.trim(),variant:po.rows[Number(el('variant').value)],
  ...Object.fromEntries(Object.entries(allQuant).map(([id,key])=>[key,number(id)])),
  cutShift:el('cut-shift').value,sewShift:el('sew-shift').value,
  sentAt:el('cut-at').value+el('cut-zone').value,receivedAt:el('sew-at').value+el('sew-zone').value};
}
function resetReview(){
 preview=view=null;el('report').hidden=true;el('notice').textContent='';
}
function render(input,result,saved=null){
 const label=[input.variant.style,input.variant.colour,input.variant.size].join(' / ');
 el('report-scope').textContent=[result.orderId,result.revision,result.site,result.line,result.lot,result.transferId,label].join(' · ');
 el('report-version').textContent=!saved?'Unsaved observation':saved.current?'Current saved observation':'Earlier saved observation · history only';
 el('times').textContent='Sent '+input.sentAt.replace('T',' ')+' ('+input.cutShift+') · Received '+input.receivedAt.replace('T',' ')+' ('+input.sewShift+')';
 el('status').textContent=result.state;el('next').textContent=result.next;
 const stats=[['Planned pieces',result.planned],['Cutting sent',result.reportedSent],['Sewing received',result.reportedReceived],['Good pieces reported',result.good],['Sewing rejects',result.rejected],['Sewing holds',result.held],['Cutting balance',result.cuttingClosing],['Sewing balance',result.sewingClosing],['Release','Not authorised']];
 el('metrics').replaceChildren(...stats.map(([k,v])=>{const g=node('div');g.append(node('dt',k),node('dd',v));return g;}));
 el('save').hidden=!!saved;el('print').hidden=!saved;el('correct').hidden=!saved?.current;
 for(const [id,route] of [['show-plan','../tna/'],['show-packing','../packing/checked.html']]){
  const link=el(id);link.hidden=!saved?.current;
  if(saved?.current)link.href=route+'?'+new URLSearchParams({movement:saved.id,from:saved.po.sourceCheckId});
  else link.removeAttribute('href');
 }
 view=saved;el('report').hidden=false;el('title').focus();
}
basis=guard();
if(basis){
 el('scope').textContent=[basis.orderId,basis.revision,basis.site].join(' · ');
 el('variant').append(new Option('Choose a checked variant',''),...basis.rows.map((r,i)=>new Option([r.style,r.colour,r.size].join(' / ')+' · '+r.quantity+' pieces',i)));
 el('work').hidden=false;history(basis);
}
el('form').addEventListener('input',()=>{dirty=true;resetReview();});
el('form').addEventListener('submit',event=>{
 event.preventDefault();resetReview();const po=guard();if(!po)return;
 try{
  const input=read(po),result=reviewProductionMovement(po,input);
  preview={input,source:el('source').value.trim(),supersedes:correction?.id??null,id:crypto.randomUUID()};
  render(input,result);
 }catch(error){el('notice').textContent=error.message;}
});
el('save').addEventListener('click',async()=>{
 if(saving||!preview)return;saving=true;const pending=preview;
 try{
  if(!navigator.locks)throw Error('Use a browser that can save this movement safely.');
  await navigator.locks.request('vesa-production-'+basis.sourceCheckId,()=>{
   const po=guard();if(!po||pending!==preview)return;
   const record=recordMovement(releaseLocal,po,{...pending,at:new Date().toISOString()});
   preview=null;correction=null;dirty=false;lockScope(false);history(po,record.id);render(record.input,record.result,record);
   el('notice').textContent=record.supersedes?'Correction saved. The earlier observation was kept.':'Observation saved.';
  });
 }catch(error){el('notice').textContent=error.message;}
 finally{saving=false;}
});
el('open-saved').addEventListener('click',()=>{
 const po=guard();if(!po)return;
 if(dirty&&!window.confirm('Discard unsaved edits and open this saved movement?'))return;
 try{
  const record=movementCopy(releaseLocal,po,el('saved').value);resetReview();correction=null;dirty=false;lockScope(false);render(record.input,record.result,record);
 }catch(error){el('notice').textContent=error.message;}
});
el('correct').addEventListener('click',()=>{
 const po=guard();if(!po||!view)return;
 try{
  const record=movementCopy(releaseLocal,po,view.id);
  if(!record.current)throw Error('Open the current matching transfer before correcting it.');
  keepForm(record.input,po);resetReview();correction=record;dirty=true;lockScope(true);el('source').focus();
 }catch(error){el('notice').textContent=error.message;}
});
el('new').addEventListener('click',()=>{
 if(dirty&&!window.confirm('Discard the unsaved correction and start a new movement?'))return;
 el('form').reset();correction=null;dirty=false;lockScope(false);resetReview();el('lot').focus();
});
function printable(){return guard()&&view&&!el('report').hidden;}
el('print').addEventListener('click',()=>{if(printable())window.print();});
window.addEventListener('beforeprint',()=>{if(!printable())el('report').hidden=true;});
window.addEventListener('pageshow',guard);
onReleaseStorage(e=>{
 if([manualHandoffKey,null].includes(e.key))guard();
 if(basis&&e.key===movementJournalKey(basis)){
  const po=guard();if(!po)return;history(po);
  if(view){
   try{const updated=movementCopy(releaseLocal,po,view.id);if(updated.current!==view.current)render(updated.input,updated.result,updated);}
   catch{resetReview();}
  }
 }
});
