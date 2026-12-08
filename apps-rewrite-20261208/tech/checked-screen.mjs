import {releaseLocal,releaseSession,onReleaseStorage} from "../release-store.mjs";
import {transferKey} from '../order/practice.mjs';
import {manualHandoffKey,readManualHandoff} from '../order/manual-handoff.mjs';
import {reviewTechPack,maxSpecRows} from './checked.mjs';
import {freezeTechPack,openTechPack,techPackVersions} from './checked-copies.mjs';
import {specWorkbook} from './spec-workbook.mjs';
const el=id=>document.getElementById(id);
const node=(tag,value='')=>Object.assign(document.createElement(tag),{textContent:String(value)});
const fields=['point','unit','target','lower','upper'],keys=['style','colour','size'];
let candidate=null,basis=null,checked=null,rendered=null,rows=[],page=0,edit=-1,dirty=false,busy=false;
try{candidate=JSON.parse(releaseSession.getItem(transferKey)??'null');}catch{}
function guard(){
 const po=candidate?.kind==='manual-po'?readManualHandoff(releaseLocal,candidate.sourceCheckId):null;
 if(!po&&basis){checked=rendered=null;el('work').hidden=true;el('report').hidden=true;el('notice').textContent='This spec belongs to an earlier checked PO. Open Tech Pack from the current PO.';}
 return po;
}
function reset(){checked=rendered=null;el('report').hidden=true;el('notice').textContent='';}
function resetEdit(){
 edit=-1;for(const k of fields)el(k).value=k==='unit'?'cm':'';
 el('put').textContent='Add measurement';el('cancel-edit').hidden=true;
}
function grid(){
 const first=page*12,list=rows.slice(first,first+12);
 el('entered').textContent=rows.length+' measurement '+(rows.length===1?'point':'points')+' entered';
 el('row-editor').hidden=!rows.length;el('prev').disabled=page===0;el('next').disabled=first+12>=rows.length;
 el('row-list').start=first+1;el('row-list').replaceChildren(...list.map((r,i)=>{
  const ix=first+i,li=node('li',r.point+' · '+(r.target||'missing')+' '+r.unit);
  const editBtn=node('button','Edit'),remove=node('button','Remove');
  editBtn.type=remove.type='button';editBtn.setAttribute('aria-label','Edit '+r.point);remove.setAttribute('aria-label','Remove '+r.point);
  editBtn.addEventListener('click',()=>{edit=ix;for(const k of fields)el(k).value=r[k]??'';el('put').textContent='Update measurement';el('cancel-edit').hidden=false;el('point').focus();});
  remove.addEventListener('click',()=>{rows.splice(ix,1);resetEdit();page=Math.max(0,Math.min(page,Math.ceil(rows.length/12)-1));grid();dirty=true;reset();});
  li.append(editBtn,remove);return li;
 }));
}
function parseTable(text,columns,header,limit){
 const lines=text.split(/\r?\n/).filter(line=>line.trim());
 if(lines[0]?.split('\t')[0].trim().toLowerCase()===header)lines.shift();
 if(lines.length>limit)throw Error('This check accepts up to '+limit.toLocaleString('en-US')+' rows. Nothing was imported.');
 return lines.map((line,ix)=>{
  const cells=line.split('\t').map(v=>v.trim());if(cells.length!==columns.length)throw Error('Check the number of Excel cells on row '+(ix+1)+'.');
  return Object.fromEntries(columns.map((k,i)=>[k,cells[i]]));
 });
}
function validMeasurement(r){
 if(!r.point||r.point.length>80)throw Error('Enter a measurement point.');
 if(!['cm','mm','in'].includes(r.unit))throw Error('Use cm, mm or in for each pasted row.');
 if(!['target','lower','upper'].every(k=>r[k]===''||/^(0|[1-9]\d{0,5})(\.\d{1,3})?$/.test(r[k])))throw Error('Use numeric measurements and tolerances, or leave unknown values blank.');
 return r;
}
function validatedRows(rs){
 const seen=new Set();
 return rs.map(r=>{validMeasurement(r);const k=r.point.trim().replace(/\s+/g,' ').toLowerCase();
  if(seen.has(k))throw Error('Measurement point '+r.point+' appears twice.');seen.add(k);return r;});
}
function inputs(po){
 return {variant:po.rows[Number(el('variant').value)],spec:el('spec').value.trim(),date:el('date').value,state:el('state').value,reference:el('ref').value.trim(),
  measurements:rows,materials:parseTable(el('materials').value,['name','unit','quantity'],'material',40),workmanship:el('instructions').value.split(/\r?\n/).map(s=>s.trim()).filter(Boolean)};
}
function hydrate(po,input){
 for(const [id,k] of [['spec','spec'],['date','date'],['state','state'],['ref','reference']])el(id).value=input[k]??'';
 el('variant').value=String(po.rows.findIndex(r=>keys.every(k=>r[k]===input.variant[k])));
 rows=input.measurements.map(r=>Object.fromEntries(fields.map(k=>[k,String(r[k]??'')])));page=0;resetEdit();grid();
 el('materials').value=input.materials.map(r=>[r.name,r.unit,r.quantity??''].join('\t')).join('\n');
 el('instructions').value=input.workmanship.join('\n');
}
function history(po,version=null){
 try{
  const versions=techPackVersions(releaseLocal,po),select=el('saved');
  select.replaceChildren(...versions.map(v=>new Option('Copy '+v.version+' · '+v.spec+' · '+v.variant.size,v.version)));
  if(versions.length)select.value=String(version??versions.at(-1).version);
  el('history').hidden=!versions.length;
 }catch(error){el('history').hidden=true;el('notice').textContent=error.message;}
}
function render(po,r,copy=null){
 el('report-scope').textContent=[po.orderId,po.revision,po.site,r.spec,r.date,r.variant.style,r.variant.colour,r.variant.size].join(' · ');
 el('version').textContent=copy?'Frozen copy '+copy.version:'Unsaved draft';
 el('status').textContent=r.state+' · '+r.measurements.length+' measurement '+(r.measurements.length===1?'point':'points');
 el('missing').textContent=r.missing.length?r.missing.length+' rows need more information. Unknown values are blank in Excel.':'';
 el('measurement-rows').replaceChildren(...r.measurements.map(m=>{
  const tr=node('tr');tr.append(...fields.map(k=>node('td',m[k]??'Not recorded')));return tr;
 }));
 el('material-rows').replaceChildren(...r.materials.map(m=>node('li',m.name+' · '+(m.quantity??'Not recorded')+' '+m.unit)));
 el('material-report').hidden=!r.materials.length;
 el('instruction-rows').replaceChildren(...r.workmanship.map(t=>node('li',t)));el('instruction-report').hidden=!r.workmanship.length;
 rendered=copy;el('report').hidden=false;el('freeze').hidden=!!copy;el('print').hidden=el('excel').hidden=!copy;el('title').focus();
}
basis=guard();
if(basis){
 el('scope').textContent=[basis.orderId,basis.revision,basis.site].join(' · ');
 el('variant').append(new Option('Choose a checked variant',''),...basis.rows.map((r,i)=>new Option(keys.map(k=>r[k]).join(' / '),i)));
 el('work').hidden=false;history(basis);grid();
}
el('form').addEventListener('input',()=>{dirty=true;reset();});
el('put').addEventListener('click',()=>{
 if(!guard())return;
 try{
  const value=Object.fromEntries(fields.map(k=>[k,el(k).value.trim()])),next=[...rows];
  if(edit<0){if(next.length>=maxSpecRows)throw Error('This specification has reached 1,500 rows.');next.push(value);}
  else next[edit]=value;
  rows=validatedRows(next);page=Math.floor((edit<0?rows.length-1:edit)/12);dirty=true;reset();resetEdit();grid();el('point').focus();
 }catch(error){el('notice').textContent=error.message;}
});
el('cancel-edit').addEventListener('click',resetEdit);
el('use-rows').addEventListener('click',()=>{
 if(!guard())return;
 try{
  const incoming=validatedRows(parseTable(el('paste').value,fields,'measurement point',maxSpecRows));
  if(!incoming.length)throw Error('Paste at least one measurement row.');
  if(rows.length&&!window.confirm('Replace the unsaved measurement rows with the pasted rows?'))return;
  rows=incoming;page=0;dirty=true;reset();resetEdit();grid();el('paste').value='';el('notice').textContent=rows.length+' measurement rows loaded.';
 }catch(error){el('notice').textContent=error.message;}
});
el('prev').addEventListener('click',()=>{page=Math.max(0,page-1);grid();});
el('next').addEventListener('click',()=>{page++;grid();});
el('form').addEventListener('submit',event=>{
 event.preventDefault();reset();const po=guard();if(!po)return;
 try{
  if(edit>=0||el('point').value.trim())throw Error('Add or update the edited measurement before reviewing.');
  const data=inputs(po),r=reviewTechPack(po,data);checked=data;render(po,r);
 }catch(error){el('notice').textContent=error.message;}
});
el('freeze').addEventListener('click',async()=>{
 if(!checked||busy)return;const pending=checked;busy=true;
 try{
  if(!navigator.locks)throw Error('Use a browser that can safely freeze the specification.');
  await navigator.locks.request('vesa-tech-'+basis.sourceCheckId,()=>{
   const po=guard();if(!po||checked!==pending)return;
   const v=freezeTechPack(releaseLocal,po,pending,new Date().toISOString());
   const copy=openTechPack(releaseLocal,po,v);checked=null;dirty=false;history(po,v);render(po,copy.result,copy);
   el('notice').textContent='Specification frozen. No production release.';
  });
 }catch(error){el('notice').textContent=error.message;}
 finally{busy=false;}
});
el('open-saved').addEventListener('click',()=>{
 const po=guard();if(!po)return;
 if(dirty&&!window.confirm('Discard unsaved entries and reopen this revision?'))return;
 try{const copy=openTechPack(releaseLocal,po,Number(el('saved').value));reset();hydrate(po,copy.input);dirty=false;render(po,copy.result,copy);}
 catch(error){el('notice').textContent=error.message;}
});
function printable(){return guard()&&rendered&&!el('report').hidden;}
el('print').addEventListener('click',()=>{if(printable())window.print();});
el('excel').addEventListener('click',()=>{
 const po=printable();if(!po)return;
 try{
  const bytes=specWorkbook(basis,rendered),url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
  const link=node('a');link.href=url;link.download='VESA-tech-pack-copy-'+rendered.version+'.xlsx';link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
 }catch(error){el('notice').textContent=error.message;}
});
window.addEventListener('beforeprint',()=>{if(!printable())el('report').hidden=true;});
window.addEventListener('pageshow',guard);
onReleaseStorage(e=>{if([manualHandoffKey,null].includes(e.key))guard();});
