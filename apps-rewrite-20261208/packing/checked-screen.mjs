import {releaseLocal,releaseSession,onReleaseStorage} from "../release-store.mjs";
import {connectMovementContext} from '../production/movement-context.mjs';
import {ensurePackingTransfer} from './shipment-transfer.mjs';
import {packingWorkbook,readPackingWorkbook} from './workbook.mjs';
import {packingCopies,savePackingCopy,openPackingCopy} from './checked-copies.mjs';
import {transferKey} from '../order/practice.mjs';
import {manualHandoffKey,readManualHandoff} from '../order/manual-handoff.mjs';
import {checkCheckedPacking} from './checked.mjs';
const el=id=>document.getElementById(id);
const node=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
let serial=0, candidate=null, basis=null, reportData=null, dirty=false;
const fields=[];
const numeric=(step='.1',minimum='.1')=>Object.assign(node('input'),{type:'number',step,min:minimum});
const caption=(name,input,required=false)=>{
 const line=node('p'),label=node('label',name);
 input.id='packing-field-'+ ++serial;input.required=required;label.htmlFor=input.id;
 line.append(label,input);return line;
};
const optional=(input,multiplier)=>input.value===''?null:Math.round(input.valueAsNumber*multiplier);
function scope(){
 let current=null;
 try{if(candidate?.kind==='manual-po')current=readManualHandoff(releaseLocal,candidate.sourceCheckId);}catch{}
 if(!current&&basis){el('work').hidden=true;el('report').hidden=true;el('notice').textContent='This packing check belongs to an earlier checked PO. Open the current PO.';}
 return current;
}
try{
 candidate=JSON.parse(releaseSession.getItem(transferKey)??'null');basis=scope();
}catch{}
connectMovementContext();
function invalidate(){reportData=null;el('report').hidden=true;el('notice').textContent='';}
function button(title,action){const x=node('button',title);x.type='button';x.addEventListener('click',action);return x;}
function addCarton(previous=null){
 if(!basis||fields.length>=50)return;
 invalidate();
 const box=node('fieldset'),legend=node('legend'),id=Object.assign(node('input'),{maxLength:80}),printLabel=Object.assign(node('input'),{maxLength:80});
 const dimensions=[numeric(),numeric(),numeric()],weight=numeric('.001','.001');
 const grouping=node('div');grouping.className='pairs';
 const lines=node('div'), contents=[];
 function renameLines(){contents.forEach((r,i)=>{r.wrap.firstChild.textContent='Packed line '+(i+1);r.remove.disabled=contents.length===1;});addLineButton.disabled=contents.length>=60;}
 function addLine(focus=false,prior=null){
  if(contents.length>=60)return;
  invalidate();
  const wrap=node('fieldset'),select=node('select');
  for(const [i,r] of basis.rows.entries())select.add(new Option(r.style+' / '+r.colour+' / '+r.size,String(i)));
  select.add(new Option('Other style, colour or size','other'));
  const variantFields=['Style','Colour','Size'].map(name=>({name,input:Object.assign(node('input'),{maxLength:48})}));
  const other=node('fieldset');other.append(node('legend','Additional variant'),...variantFields.map(v=>caption(v.name,v.input,true)));
  const sync=()=>{other.hidden=other.disabled=select.value!=='other';};select.addEventListener('change',sync);sync();
  const qty=numeric('1','1');
  if(prior){
   const i=basis.rows.findIndex(r=>['style','colour','size'].every(k=>r[k]===prior[k]));
   select.value=i<0?'other':String(i);sync();
   if(i<0)for(const v of variantFields)v.input.value=prior[v.name.toLowerCase()];
   qty.value=String(prior.quantity);
  }

  const row={wrap,read(){
   const variant=select.value==='other'?Object.fromEntries(variantFields.map(v=>[v.name.toLowerCase(),v.input.value.trim()])):basis.rows[Number(select.value)];
   return {...variant,quantity:qty.valueAsNumber,cartonId:id.value.trim(),lineId:qty.id};
  }};
  row.remove=button('Remove packed line',()=>{contents.splice(contents.indexOf(row),1);wrap.remove();renameLines();invalidate();dirty=true;addLineButton.focus();});
  wrap.append(node('legend'),caption('Checked order variant',select,true),other,caption('Packed pieces',qty,true),row.remove);
  contents.push(row);lines.append(wrap);renameLines();if(focus)select.focus();
 }
 const addLineButton=button('Add mixed size or style',()=>{dirty=true;addLine(true);});
 grouping.append(...dimensions.map((d,i)=>caption(['Carton length (cm)','Carton width (cm)','Carton height (cm)'][i],d)),caption('Gross weight (kg)',weight));
 const item={box,read(){return {carton:{id:id.value.trim(),label:printLabel.value.trim(),lengthMm:optional(dimensions[0],10),widthMm:optional(dimensions[1],10),heightMm:optional(dimensions[2],10),grossGrams:optional(weight,1000)},packed:contents.map(r=>r.read())};}};
 item.remove=button('Remove carton',()=>{fields.splice(fields.indexOf(item),1);box.remove();rename();invalidate();dirty=true;el('add-carton').focus();});
 box.append(legend,caption('Physical carton ID',id,true),caption('Printed carton label',printLabel),grouping,lines,addLineButton,item.remove);

 if(previous){
  id.value=previous.carton.id;printLabel.value=previous.carton.label;
  [previous.carton.lengthMm,previous.carton.widthMm,previous.carton.heightMm].forEach((v,i)=>dimensions[i].value=v===null?'':String(v/10));
  weight.value=previous.carton.grossGrams===null?'':String(previous.carton.grossGrams/1000);
 }
 fields.push(item);el('cartons').append(box);
 if(previous)for(const line of previous.packed)addLine(false,line);else addLine();
 rename();return id;
}
function rename(){
 fields.forEach((item,i)=>{item.box.firstChild.textContent='Carton '+(i+1);item.remove.disabled=fields.length===1;});
 el('add-carton').disabled=fields.length>=50;
}
if(basis){
 const qty=basis.rows.reduce((s,r)=>s+r.quantity,0);
 el('scope').textContent=[basis.orderId,basis.revision,basis.site,qty+' checked pieces'].join(' · ');
 el('work').hidden=false;addCarton();showCopies();
}
el('add-carton').addEventListener('click',()=>{dirty=true;addCarton()?.focus();});
el('entry').addEventListener('input',()=>{dirty=true;invalidate();});
el('entry').addEventListener('submit',event=>{
 event.preventDefault();invalidate();
 const current=scope();if(!current)return;
 try{
  const entries=fields.map(f=>f.read()),cartons=entries.map(x=>x.carton),packed=entries.flatMap(x=>x.packed);
  const data={cartons,packed,door:{widthMm:optional(el('door-width'),10),heightMm:optional(el('door-height'),10)},payloadGrams:optional(el('payload'),1000),volumeLimitM3:el('volume-limit').valueAsNumber};
  const out=checkCheckedPacking({basis,current,...data});
  reportData=data;
  const r=out.result;
  el('report-scope').textContent=el('scope').textContent;
  el('status').textContent=r.quantities.status;
  el('differences').replaceChildren(...r.quantities.differences.map(x=>node('li',[x.style,x.colour,x.size].join(' / ')+': '+(x.difference>0?'+':'')+x.difference+' pieces')));
  el('carton-count').textContent=r.physicalCount;
  el('cubic-volume').textContent=r.volumeM3===null?r.knownVolumeM3.toFixed(3)+' m³ known · '+(r.volumeFits===false?'Known volume exceeds limit':'Total volume unknown'):r.volumeM3.toFixed(3)+' m³ · '+(r.volumeFits?'Within limit':'Over limit');
  el('gross-weight').textContent=r.payloadState+' · '+r.knownGrossGrams/1000+' kg known';
  el('door-clearance').textContent=r.doorState;
  el('carton-list').replaceChildren(...cartons.map(box=>node('li',box.id+(box.label?' · label '+box.label:'')+' · '+packed.filter(r=>r.cartonId===box.id).reduce((sum,r)=>sum+r.quantity,0)+' pieces')));
  el("open-shipment").hidden=el("open-inspection").hidden=!out.quantitiesMatch;
  el('report').hidden=false;el('report-title').focus();
 }catch(error){el('notice').textContent=error.message;}
});
function useCartons(data){
 fields.splice(0);el('cartons').replaceChildren();
 for(const carton of data.cartons)addCarton({carton,packed:data.packed.filter(r=>r.cartonId.trim().toLowerCase()===carton.id.trim().toLowerCase())});
}
let imported=null,fileVersion=0;
el('packing-template').addEventListener('click',()=>{
 if(!scope())return;
 const url=URL.createObjectURL(new Blob([packingWorkbook(basis)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
 const link=node('a');link.href=url;link.download='VESA-packing-template-'+basis.orderId+'.xlsx';link.click();setTimeout(()=>URL.revokeObjectURL(url),2000);
});
el('packing-file').addEventListener('change',async()=>{
 const version=++fileVersion;imported=null;el('apply-packing').hidden=true;el('import-notice').textContent='';
 const file=el('packing-file').files[0];if(!file||!scope())return;
 if(file.size>3_000_000){el('import-notice').textContent='Use a packing workbook smaller than 3 MB.';return;}
 try{
  const data=await readPackingWorkbook(new Uint8Array(await file.arrayBuffer()),basis);
  if(version!==fileVersion||!scope())return;
  imported=data;el('apply-packing').hidden=false;
  el('import-notice').textContent=data.cartons.length+' physical cartons · '+data.packed.length+' packing lines ready to preview. Entries unchanged.';
 }catch(error){if(version===fileVersion)el('import-notice').textContent=error.message;}
});
el('apply-packing').addEventListener('click',()=>{
 if(!imported||!scope())return;
 if(dirty&&!window.confirm('Replace the unsaved carton entries with these workbook rows?'))return;
 useCartons(imported);imported=null;dirty=true;el('apply-packing').hidden=true;el('packing-file').value='';
 el('import-notice').textContent='Excel rows loaded. Set container limits and run the check.';
});
function showCopies(){
 const current=scope(),host=el('packing-history');host.replaceChildren();if(!current)return;
 try{
  const copies=packingCopies(releaseLocal,basis,current);if(!copies.length)return;
  const select=node('select');copies.forEach((copy,i)=>select.add(new Option('Copy '+(i+1)+' · '+copy.at.slice(0,19).replace('T',' ')+' UTC',String(i))));
  host.append(caption('Saved packing copies',select),button('Open packing copy',()=>{
   const current=scope();if(!current)return;
   if(dirty&&!window.confirm('Replace the unsaved entries with this packing copy?'))return;
   try{
    const data=openPackingCopy(releaseLocal,basis,current,Number(select.value));
    useCartons(data);
    el('door-width').value=String(data.door.widthMm/10);el('door-height').value=String(data.door.heightMm/10);
    el('payload').value=String(data.payloadGrams/1000);el('volume-limit').value=String(data.volumeLimitM3);
    dirty=false;el('entry').requestSubmit();el('notice').textContent='Saved packing copy reopened and checked against this PO.';
   }catch(error){el('notice').textContent=error.message;}
  }));
 }catch(error){el('notice').textContent=error.message;}
}
el('save-packing').addEventListener('click',()=>{
 const current=scope();if(!current||!reportData||el('report').hidden)return;
 try{
  savePackingCopy(releaseLocal,basis,current,reportData,new Date().toISOString());
  showCopies();dirty=false;el('notice').textContent='New packing copy saved in this browser.';
 }catch(error){el('notice').textContent=error.message;}
});
el('print').addEventListener('click',()=>{if(!el('report').hidden&&scope())window.print();});
window.addEventListener('beforeprint',scope);
onReleaseStorage(event=>{if(event.key===manualHandoffKey||event.key===null)scope();});
for(const [control,page] of [['open-shipment','shipment'],['open-inspection','inspection']]){
 el(control).addEventListener('click',()=>{
  const current=scope();if(!current||!reportData||el('report').hidden)return;
  try{
   const id=ensurePackingTransfer(releaseLocal,{id:crypto.randomUUID(),at:new Date().toISOString(),basis,current,data:reportData});
   window.location.assign('../'+page+'/checked.html?packing='+encodeURIComponent(id));
  }catch(error){el('notice').textContent=error.message;}
 });
}
