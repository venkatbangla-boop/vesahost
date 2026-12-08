import {releaseLocal,releaseSession,onReleaseStorage} from "../release-store.mjs";
import {transferKey} from '../order/practice.mjs';
import {manualHandoffKey,readManualHandoff} from '../order/manual-handoff.mjs';
import {packingTransferPointer,readPackingTransfer} from '../packing/shipment-transfer.mjs';
import {cartonsFor,inspectCheckedCarton} from './checked.mjs';
import {inspectionHistory,saveCartonObservation,inspectionJournalKey} from './carton-journal.mjs';
const el=id=>document.getElementById(id);
const node=(tag,value='')=>Object.assign(document.createElement(tag),{textContent:String(value)});
const id=new URLSearchParams(location.search).get('packing'),num=id=>el(id).valueAsNumber;
let last=null,savePending=false;
function load(){
 try{
  const ctx=JSON.parse(releaseSession.getItem(transferKey)??'null');
  const current=ctx?.kind==='manual-po'?readManualHandoff(releaseLocal,ctx.sourceCheckId):null;
  const pack=readPackingTransfer(releaseLocal,{id,current});
  el('scope').textContent=[pack.scope.orderId,pack.scope.revision,pack.scope.site,pack.packedPieces+' packed pieces'].join(' · ');
  el('work').hidden=false;return pack;
 }catch{
  last=null;el('work').hidden=true;el('report').hidden=true;
  if(id)el('notice').textContent='This packing list is no longer current. Reopen it from Packing.';
  return null;
 }
}
function clear(){last=null;el('report').hidden=true;el('notice').textContent='';}
function options(pack){
 const history=inspectionHistory(releaseLocal,pack),opened=new Set(history.map(x=>x.observation.carton));
 const saved=el('saved'),carton=el('carton'),prev=carton.value;
 carton.replaceChildren(new Option('Choose one carton',''));
 for(const box of cartonsFor(pack)){
  const line=new Option(box.id+(box.label?' · printed '+box.label:'')+(opened.has(box.id)?' · already recorded':''),box.id);line.disabled=opened.has(box.id);carton.append(line);
 }
 if(prev&&!opened.has(prev))carton.value=prev;
 else {carton.value='';el('entry').hidden=true;}
 saved.replaceChildren(...history.map(x=>new Option(x.sequence+' · '+x.observation.carton,x.sequence)));
 el('history').hidden=history.length===0;
}
function variants(pack){
 const box=cartonsFor(pack).find(x=>x.id===el('carton').value);
 el('entry').hidden=!box;
 el('variants').replaceChildren(...(box?.lines??[]).map((r,i)=>{
  const line=node('p'),input=node('input'),title=node('label',[r.style,r.colour,r.size].join(' / ')+' · pieces checked (packed '+r.quantity+')');
  input.type='number';input.min='0';input.max=r.quantity;input.required=true;input.value='0';input.id='checked-'+i;title.htmlFor=input.id;
  line.append(title,input);return line;
 }));
}
function populate(){
 const pack=load();if(!pack)return;
 try{options(pack);}catch(error){el('work').hidden=true;el('notice').textContent=error.message;}
}
populate();
function render(pack,observation,sequence=null){
 const r=observation;
 el('report-scope').textContent=el('scope').textContent+' · carton '+r.carton+(r.label?' · printed '+r.label:'');
 el('report-version').textContent=sequence?'Saved observation '+sequence:'Unsaved observation';
 const entries=[['Pieces checked',r.units],['Pieces with defects',r.defective],['Defect counts','Critical '+r.defectOccurrences.critical+' · Major '+r.defectOccurrences.major+' · Minor '+r.defectOccurrences.minor],['Workmanship',r.workmanship],['Measurements',r.measurements+' · '+r.outside+'/'+r.points+' points'],['Packing',r.packing],['Buyer disposition',r.buyerDisposition],['Release','Not authorised']];
 el('metrics').replaceChildren(...entries.map(([key,value])=>{const g=node('div');g.append(node('dt',key),node('dd',value));return g;}));
 el('report-variants').replaceChildren(...r.variants.map(x=>node('li',[x.style,x.colour,x.size].join(' / ')+': '+x.checked+' checked of '+x.quantity+' packed')));
 el('save').hidden=!!sequence;
 el('print').hidden=!sequence;
 el('report').hidden=false;el('result-title').focus();
}
el('carton').addEventListener('change',()=>{clear();const pack=load();if(!pack)return;
 for(const field of ['defective','critical','major','minor','points','outside'])el(field).value='0';
 el('packing').selectedIndex=0;variants(pack);
});
el('form').addEventListener('input',clear);
el('form').addEventListener('submit',event=>{
 event.preventDefault();clear();const pack=load();if(!pack)return;
 try{
  const input={carton:el('carton').value,checked:[...el('variants').querySelectorAll('input')].map(el=>el.valueAsNumber),
   defective:num('defective'),defects:{critical:num('critical'),major:num('major'),minor:num('minor')},points:num('points'),outside:num('outside'),packing:el('packing').value};
  const checked=inspectCheckedCarton(pack,input,inspectionHistory(releaseLocal,pack).map(x=>x.observation.carton));
  last=input;render(pack,checked);
 }catch(error){el('notice').textContent=error.message;}
});
el('save').addEventListener('click',async()=>{
 if(savePending||!last)return;savePending=true;const input=last;
 const commit=()=>{
  const pack=load();if(!pack||last!==input)return;
  const result=saveCartonObservation(releaseLocal,pack,input,new Date().toISOString());
  last=null;options(pack);render(pack,result.observation,result.sequence);
 };
 try{
  if(!navigator.locks)throw Error('Use a browser that can save this carton without creating duplicate openings.');
  await navigator.locks.request('vesa-inspection-'+id,commit);
 }catch(error){el('notice').textContent=error.message;}
 finally{savePending=false;}
});
el('open-saved').addEventListener('click',()=>{
 const pack=load();if(!pack)return;
 if(last&&!window.confirm('Discard the unsaved observation and open this saved carton?'))return;
 try{
  const selected=inspectionHistory(releaseLocal,pack).find(x=>String(x.sequence)===el('saved').value);
  if(!selected)throw Error('Select a saved carton observation.');
  last=null;el('notice').textContent='';render(pack,selected.observation,selected.sequence);
 }catch(error){el('notice').textContent=error.message;}
});
el('print').addEventListener('click',()=>{if(load()&&!el('print').hidden&&!el('report').hidden)window.print();});
window.addEventListener('beforeprint',()=>{load();if(el('print').hidden)el('report').hidden=true;});
onReleaseStorage(e=>{if([manualHandoffKey,packingTransferPointer,null,inspectionJournalKey(id)].includes(e.key))populate();});
window.addEventListener('pageshow',populate);
