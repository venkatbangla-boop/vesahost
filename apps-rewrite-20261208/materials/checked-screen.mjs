import {releaseLocal,releaseSession,onReleaseStorage} from "../release-store.mjs";
import {showTechReference,techPackKey} from '../tech/reference.mjs';
import {transferKey} from '../order/practice.mjs';
import {manualHandoffKey,readManualHandoff} from '../order/manual-handoff.mjs';
import {materialAmount} from './checked.mjs';
import {materialCopies,openMaterialCheck,saveMaterialCheck,materialJournalKey,refreshMaterialCheck} from './checked-copies.mjs';
const el=id=>document.getElementById(id);
const node=(tag,value='')=>Object.assign(document.createElement(tag),{textContent:String(value)});
const chosen=(a,b)=>['style','colour','size'].every(k=>a[k]===b[k]);
const units=[['kg','kg'],['m','metres'],['pcs','pieces']];
let candidate=null,basis=null,preview=null,dirty=false,saving=false,serial=0;
const lots=[];
try{candidate=JSON.parse(releaseSession.getItem(transferKey)??'null');}catch{}
function refreshTech(){showTechReference(releaseLocal,guard(),el('variant'),el('tech-context'));}
function guard(){
 const po=candidate?.kind==='manual-po'?readManualHandoff(releaseLocal,candidate.sourceCheckId):null;
 if(!po&&basis){preview=null;el('work').hidden=true;el('report').hidden=true;el('notice').textContent='This material check belongs to an earlier PO. Open Materials from the current checked PO.';}
 return po;
}
function reset(){preview=null;el('report').hidden=true;el('notice').textContent='';}
function labeled(label,input){
 const p=node('p'),tag=node('label',label);input.id='material-field-'+ ++serial;tag.htmlFor=input.id;p.append(tag,input);return p;
}
function rename(){
 el('add-lot').disabled=lots.length>=20;
 lots.forEach((l,i)=>{l.title.textContent='Material lot '+(i+1);l.remove.disabled=lots.length===1;});
}
function addLot(prior={}){
 if(lots.length>=20)return null;
 const wrap=node('fieldset'),title=node('legend'),core=node('div'),controls={};
 core.className='pairs';
 const field=(k,label,value='',extra={})=>{
  const input=Object.assign(node('input'),extra);input.value=value;
  controls[k]=input;return labeled(label,input);
 };
 core.append(field('id','Physical lot ID',prior.id??'',{required:true,maxLength:80}),field('bom','Lot BOM revision',prior.bom??el('bom').value,{required:true,maxLength:80}));
 const unit=node('select');unit.append(...units.map(([v,t])=>new Option(t,v)));unit.value=prior.unit??el('unit').value;controls.unit=unit;
 core.append(labeled('Lot unit',unit));
 for(const [k,label] of [['booked','Booked quantity'],['received','Received quantity'],['allocated','Allocated quantity']])core.append(field(k,label,prior[k]??'0',{required:true,inputMode:'decimal'}));
 const detail=node('details'),summary=node('summary','QA and issue evidence'),grid=node('div');grid.className='pairs';
 const qa=node('select');qa.append(...['Pending','Released in practice','Rejected'].map(t=>new Option(t==='Released in practice'?'Released':t,t)));qa.value=prior.qa??'Pending';controls.qa=qa;
 grid.append(labeled('Lab / shade status',qa),field('released','QA-released quantity',prior.released??'0',{required:true,inputMode:'decimal'}),field('issued','Issued quantity',prior.issued??'0',{required:true,inputMode:'decimal'}),field('qaReference','QA reference',prior.qaReference??'',{maxLength:80}),field('expiry','QA expiry date',prior.expiry??'',{type:'date'}));
 const other=node('input'),label=node('label');other.type='checkbox';other.checked=prior.otherOrder===true;controls.otherOrder=other;label.className='check';label.append(other,' Another PO claims this lot');
 detail.append(summary,grid,label);
 const remove=node('button','Remove lot');remove.type='button';
 const value={title,wrap,remove,controls};remove.addEventListener('click',()=>{lots.splice(lots.indexOf(value),1);wrap.remove();rename();dirty=true;reset();el('add-lot').focus();});
 wrap.append(title,core,detail,remove);lots.push(value);el('lots').append(wrap);rename();return controls.id;
}
function inputs(po){
 return {name:el('name').value.trim(),variant:po.rows[Number(el('variant').value)],bom:el('bom').value.trim(),unit:el('unit').value,
  asOf:el('as-of').value,required:el('required').value.trim(),basis:el('basis').value,basisReference:el('basis-ref').value.trim(),
  lots:lots.map(({controls})=>Object.fromEntries(Object.entries(controls).map(([k,x])=>[k,k==='otherOrder'?x.checked:x.value.trim()])))};
}
function fill(po,data){
 for(const [id,k] of [['name','name'],['bom','bom'],['unit','unit'],['as-of','asOf'],['required','required'],['basis','basis'],['basis-ref','basisReference']])el(id).value=data[k]??'';
 el('variant').value=String(po.rows.findIndex(row=>chosen(row,data.variant)));
 lots.splice(0);el('lots').replaceChildren();data.lots.forEach(addLot);refreshTech();
}
function history(po,n=null){
 try{
  const rows=materialCopies(releaseLocal,po),select=el('saved');
  select.replaceChildren(...rows.map(x=>new Option('Check '+x.version+' · '+x.name+' / '+x.bom,x.version)));
  if(rows.length)select.value=String(n??rows.at(-1).version);
  el('history').hidden=!rows.length;
 }catch(error){el('history').hidden=true;el('notice').textContent=error.message;}
}
function render(po,data,version=null,savedResult=null){
 const out=savedResult??refreshMaterialCheck(releaseLocal,po,data).result,fmt=x=>materialAmount(x).toLocaleString('en-US',{maximumFractionDigits:3})+' '+out.unit;
 el('report-scope').textContent=[po.orderId,po.revision,po.site,[data.variant.style,data.variant.colour,data.variant.size].join(' / '),out.name,'BOM '+out.bom,out.asOf].join(' · ');
 el('report-version').textContent=version?'Saved material check '+version:'Unsaved material check';el('status').textContent=out.state;
 const entries=[['Required',fmt(out.required)],['Usage basis',out.basis],['Booked',fmt(out.booked)],['Received',fmt(out.received)],['QA-released on record',fmt(out.released)],['Allocated on record',fmt(out.allocated)],['Unallocated requirement',fmt(out.unallocated)],['Current QA-backed allocation',fmt(out.eligible)],['Requirement not covered by current QA',fmt(out.uncovered)],['Issued on record',fmt(out.issued)],['Remaining to issue on record',fmt(out.remainingToIssue)],['Release','Not authorised']];
 el('metrics').replaceChildren(...entries.map(([k,v])=>{const g=node('div');g.append(node('dt',k),node('dd',v));return g;}));
 el('lot-results').replaceChildren(...out.lots.map(l=>node('li',l.id+' · BOM '+l.bom+' · '+(l.notes.length?l.notes.join(', '):l.qa))));
 for(const [id,route] of [['show-plan','../tna/'],['show-ppm','../ppm/']]){
  const link=el(id);link.hidden=!version;
  if(version)link.href=route+'?'+new URLSearchParams({material:String(version),from:po.sourceCheckId});
  else link.removeAttribute('href');
 }
 preview=version?null:data;el('save').hidden=!!version;el('report').hidden=false;el('title').focus();
}
basis=guard();
if(basis){
 el('scope').textContent=[basis.orderId,basis.revision,basis.site].join(' · ');
 el('variant').append(new Option('Choose variant',''),...basis.rows.map((r,i)=>new Option([r.style,r.colour,r.size].join(' / '),i)));
 el('work').hidden=false;addLot();history(basis);
}
el('add-lot').addEventListener('click',()=>{if(guard()){dirty=true;reset();addLot()?.focus();}});
el('form').addEventListener('input',()=>{dirty=true;reset();});
el('form').addEventListener('submit',event=>{
 event.preventDefault();reset();const po=guard();if(!po)return;
 try{render(po,inputs(po));}catch(error){el('notice').textContent=error.message;}
});
el('save').addEventListener('click',async()=>{
 if(!preview||saving)return;saving=true;const data=preview;
 try{
  if(!navigator.locks)throw Error('Use a browser that can save checks safely.');
  await navigator.locks.request('vesa-materials-checks',()=>{
   const po=guard();if(!po||data!==preview)return;
   const version=saveMaterialCheck(releaseLocal,po,data,new Date().toISOString());
   const copy=openMaterialCheck(releaseLocal,po,version);
   dirty=false;history(po,version);render(po,copy.input,version,copy.result);el('notice').textContent='Material check '+version+' saved. No material released.';
  });
 }catch(error){el('notice').textContent=error.message;}
 finally{saving=false;}
});
el('open-saved').addEventListener('click',()=>{
 const po=guard();if(!po)return;
 if(dirty&&!window.confirm('Discard unsaved edits and open this saved material check?'))return;
 try{
  const copy=openMaterialCheck(releaseLocal,po,Number(el('saved').value));
  fill(po,copy.input);dirty=false;render(po,copy.input,copy.version,copy.result);
 }catch(error){el('notice').textContent=error.message;}
});
el('print').addEventListener('click',()=>{if(guard()&&!el('report').hidden)window.print();});
window.addEventListener('beforeprint',guard);
el('variant').addEventListener('change',refreshTech);
window.addEventListener('pageshow',refreshTech);
onReleaseStorage(e=>{
 if(basis&&[manualHandoffKey,techPackKey(basis),null].includes(e.key))refreshTech();
 if(e.key===materialJournalKey&&preview){reset();el('notice').textContent='Saved material claims changed. Check materials again.';}
});
