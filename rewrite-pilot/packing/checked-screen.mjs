import {transferKey} from '../order/practice.mjs';
import {manualHandoffKey,readManualHandoff} from '../order/manual-handoff.mjs';
import {checkCheckedPacking} from './checked.mjs';
const el=id=>document.getElementById(id);
const node=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:text});
let serial=0, candidate=null, basis=null;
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
 try{if(candidate?.kind==='manual-po')current=readManualHandoff(localStorage,candidate.sourceCheckId);}catch{}
 if(!current&&basis){el('work').hidden=true;el('report').hidden=true;el('notice').textContent='This packing check belongs to an earlier checked PO. Open the current PO.';}
 return current;
}
try{
 candidate=JSON.parse(sessionStorage.getItem(transferKey)??'null');basis=scope();
}catch{}
function invalidate(){el('report').hidden=true;el('notice').textContent='';}
function button(title,action){const x=node('button',title);x.type='button';x.addEventListener('click',action);return x;}
function addCarton(){
 if(!basis||fields.length>=50)return;
 invalidate();
 const box=node('fieldset'),legend=node('legend'),id=Object.assign(node('input'),{maxLength:80}),printLabel=Object.assign(node('input'),{maxLength:80});
 const dimensions=[numeric(),numeric(),numeric()],weight=numeric('.001','.001');
 const grouping=node('div');grouping.className='pairs';
 const lines=node('div'), contents=[];
 function renameLines(){contents.forEach((r,i)=>{r.wrap.firstChild.textContent='Packed line '+(i+1);r.remove.disabled=contents.length===1;});addLineButton.disabled=contents.length>=60;}
 function addLine(focus=false){
  if(contents.length>=60)return;
  invalidate();
  const wrap=node('fieldset'),select=node('select');
  for(const [i,r] of basis.rows.entries())select.add(new Option(r.style+' / '+r.colour+' / '+r.size,String(i)));
  select.add(new Option('Other style, colour or size','other'));
  const variantFields=['Style','Colour','Size'].map(name=>({name,input:Object.assign(node('input'),{maxLength:48})}));
  const other=node('fieldset');other.append(node('legend','Additional variant'),...variantFields.map(v=>caption(v.name,v.input,true)));
  const sync=()=>{other.hidden=other.disabled=select.value!=='other';};select.addEventListener('change',sync);sync();
  const qty=numeric('1','1');
  const row={wrap,read(){
   const variant=select.value==='other'?Object.fromEntries(variantFields.map(v=>[v.name.toLowerCase(),v.input.value.trim()])):basis.rows[Number(select.value)];
   return {...variant,quantity:qty.valueAsNumber,cartonId:id.value.trim(),lineId:qty.id};
  }};
  row.remove=button('Remove packed line',()=>{contents.splice(contents.indexOf(row),1);wrap.remove();renameLines();invalidate();addLineButton.focus();});
  wrap.append(node('legend'),caption('Checked order variant',select,true),other,caption('Packed pieces',qty,true),row.remove);
  contents.push(row);lines.append(wrap);renameLines();if(focus)select.focus();
 }
 const addLineButton=button('Add mixed size or style',()=>addLine(true));
 grouping.append(...dimensions.map((d,i)=>caption(['Carton length (cm)','Carton width (cm)','Carton height (cm)'][i],d)),caption('Gross weight (kg)',weight));
 const item={box,read(){return {carton:{id:id.value.trim(),label:printLabel.value.trim(),lengthMm:optional(dimensions[0],10),widthMm:optional(dimensions[1],10),heightMm:optional(dimensions[2],10),grossGrams:optional(weight,1000)},packed:contents.map(r=>r.read())};}};
 item.remove=button('Remove carton',()=>{fields.splice(fields.indexOf(item),1);box.remove();rename();invalidate();el('add-carton').focus();});
 box.append(legend,caption('Physical carton ID',id,true),caption('Printed carton label',printLabel),grouping,lines,addLineButton,item.remove);
 fields.push(item);el('cartons').append(box);addLine();rename();return id;
}
function rename(){
 fields.forEach((item,i)=>{item.box.firstChild.textContent='Carton '+(i+1);item.remove.disabled=fields.length===1;});
 el('add-carton').disabled=fields.length>=50;
}
if(basis){
 const qty=basis.rows.reduce((s,r)=>s+r.quantity,0);
 el('scope').textContent=[basis.orderId,basis.revision,basis.site,qty+' checked pieces'].join(' · ');
 el('work').hidden=false;addCarton();
}
el('add-carton').addEventListener('click',()=>addCarton()?.focus());
el('entry').addEventListener('input',invalidate);
el('entry').addEventListener('submit',event=>{
 event.preventDefault();invalidate();
 const current=scope();if(!current)return;
 try{
  const entries=fields.map(f=>f.read()),cartons=entries.map(x=>x.carton),packed=entries.flatMap(x=>x.packed);
  const out=checkCheckedPacking({basis,current,cartons,packed,door:{widthMm:optional(el('door-width'),10),heightMm:optional(el('door-height'),10)},payloadGrams:optional(el('payload'),1000),volumeLimitM3:el('volume-limit').valueAsNumber});
  const r=out.result;
  el('report-scope').textContent=el('scope').textContent;
  el('status').textContent=r.quantities.status;
  el('differences').replaceChildren(...r.quantities.differences.map(x=>node('li',[x.style,x.colour,x.size].join(' / ')+': '+(x.difference>0?'+':'')+x.difference+' pieces')));
  el('carton-count').textContent=r.physicalCount;
  el('cubic-volume').textContent=r.volumeM3===null?r.knownVolumeM3.toFixed(3)+' m³ known · '+(r.volumeFits===false?'Known volume exceeds limit':'Total volume unknown'):r.volumeM3.toFixed(3)+' m³ · '+(r.volumeFits?'Within limit':'Over limit');
  el('gross-weight').textContent=r.payloadState+' · '+r.knownGrossGrams/1000+' kg known';
  el('door-clearance').textContent=r.doorState;
  el('carton-list').replaceChildren(...cartons.map(box=>node('li',box.id+(box.label?' · label '+box.label:'')+' · '+packed.filter(r=>r.cartonId===box.id).reduce((sum,r)=>sum+r.quantity,0)+' pieces')));
  el('report').hidden=false;el('report-title').focus();
 }catch(error){el('notice').textContent=error.message;}
});
el('print').addEventListener('click',()=>{if(!el('report').hidden&&scope())window.print();});
window.addEventListener('beforeprint',scope);
window.addEventListener('storage',event=>{if(event.key===manualHandoffKey||event.key===null)scope();});
