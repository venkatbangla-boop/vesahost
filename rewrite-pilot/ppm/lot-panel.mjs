import {reviewLots} from './lots.mjs';

const make=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text});
let nextField=0;
const field=(label,control)=>{const wrap=make('p',''),caption=make('label',label);control.id='lot-field-'+ ++nextField;caption.htmlFor=control.id;wrap.append(caption,control);return wrap;};

export function mountLotPanel(root,basis,getCurrent){
 const form=document.createElement('form'), rows=document.createElement('div');
 const notice=make('p',''), output=make('div','');
 notice.setAttribute('role','status');output.setAttribute('aria-live','polite');
 const add=make('button','Add lot');add.type='button';
 const run=make('button','Check lots');run.type='submit';run.className='primary';
 const entries=[];
 const reset=()=>{output.replaceChildren();notice.textContent='';};
 const append=()=>{
  if(entries.length>=60)return;
  reset();
  const box=make('fieldset','');box.append(make('legend','Lot '+(entries.length+1)));
  const id=document.createElement('input');id.required=true;id.maxLength=48;id.pattern='[a-zA-Z0-9\\-]+';
  const sku=document.createElement('select');
  basis.rows.forEach((r,i)=>{const o=make('option',r.style+' / '+r.colour+' / '+r.size+' ('+r.quantity+' checked)');o.value=String(i);sku.append(o);});
  const pieces=document.createElement('input');pieces.type='number';pieces.required=true;pieces.min='1';pieces.step='1';
  const decision=document.createElement('select');
  ['Not recorded','GO','HOLD','Conditional GO'].forEach(s=>decision.append(make('option',s)));
  const checks=Object.fromEntries(Object.entries({sample:'Approved sample',materials:'Fabric and trims',measurements:'Measurements',safety:'Safety checks'}).map(([k,label])=>{
   const s=document.createElement('select');['Pending','Passed in practice','Failed in practice'].forEach(v=>s.append(make('option',v)));
   return [k,{label,input:s}];
  }));
  const limit=document.createElement('input');limit.type='number';limit.min='1';limit.step='1';
  const until=document.createElement('input');until.type='date';
  const by=document.createElement('input');by.maxLength=100;
  const reason=document.createElement('input');reason.maxLength=140;
  const condition=make('fieldset','');condition.append(make('legend','Conditional evidence · practice only'),field('Maximum pieces',limit),field('Valid through (Bangladesh date)',until),field('Reviewer reference',by),field('Condition',reason));
  const sync=()=>{condition.hidden=condition.disabled=decision.value!=='Conditional GO';};sync();decision.addEventListener('change',sync);
  const remove=make('button','Remove lot');remove.type='button';
  const read=()=>{
   const lot=id.value.trim().toUpperCase(), lines=[{...basis.rows[Number(sku.value)],quantity:pieces.valueAsNumber}];
   return {id:lot,rows:lines,meeting:decision.value==='Not recorded'?null:{scope:basis,lot,rows:lines,recorded:decision.value,criteria:Object.fromEntries(Object.entries(checks).map(([k,v])=>[k,v.input.value])),condition:decision.value==='Conditional GO'?{limit:limit.valueAsNumber,expires:until.value+'T23:59:59.999+06:00',by:by.value,reason:reason.value}:null}};
  };
  const entry={box,read};
  remove.addEventListener('click',()=>{entries.splice(entries.indexOf(entry),1);box.remove();entries.forEach((e,i)=>e.box.firstChild.textContent='Lot '+(i+1));reset();run.disabled=!entries.length;add.disabled=false;add.focus();});
  box.append(field('Lot reference',id),field('Style / colour / size',sku),field('Pieces',pieces),field('Recorded decision',decision),...Object.values(checks).map(v=>field(v.label,v.input)),condition,remove);
  entries.push(entry);rows.append(box);run.disabled=false;add.disabled=entries.length>=60;return id;
 };
 form.addEventListener('input',reset);
 add.addEventListener('click',()=>append()?.focus());
 form.addEventListener('submit',event=>{
  event.preventDefault();reset();
  const active=getCurrent();if(!active)return;
  try{
   const result=reviewLots({basis,active,lots:entries.map(e=>e.read()),at:new Date().toISOString()});
   const list=make('ul','');
   for(const row of result.lots)list.append(make('li',row.lot+' · '+row.quantity+' pieces · Recorded: '+row.recorded+' · Readiness: '+row.readiness+' · '+row.release+(row.reasons.length?' · '+row.reasons.join(' '):'')));
   output.append(make('h3','Lot results'),list,make('p','Unallocated pieces: '+result.unallocated.reduce((n,r)=>n+r.quantity,0)),make('p','Production authorised: '+result.productionAuthorised+' pieces.'));
  }catch(error){notice.textContent=error.message;}
 });
 form.append(rows,add,run);root.append(form,notice,output);append();
 return reset;
}
