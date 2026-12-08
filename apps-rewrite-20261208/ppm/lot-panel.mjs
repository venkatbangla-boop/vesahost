import {releaseLocal,releaseSession,onReleaseStorage} from "../release-store.mjs";
import {listLotCopies,saveLotCopy,openLotCopy} from './lot-copies.mjs';
import {reviewLots} from './lots.mjs';

const make=(tag,text)=>Object.assign(document.createElement(tag),{textContent:text});
let nextField=0;
const field=(label,control)=>{const wrap=make('p',''),caption=make('label',label);control.id='lot-field-'+ ++nextField;caption.htmlFor=control.id;wrap.append(caption,control);return wrap;};

export function mountLotPanel(root,basis,getCurrent,report){
 const form=document.createElement('form'), rows=document.createElement('div');
 const notice=make('p',''), output=make('div',''), copyList=make('div','');
 notice.setAttribute('role','status');output.setAttribute('aria-live','polite');
 const add=make('button','Add lot');add.type='button';
 const run=make('button','Check lots');run.type='submit';run.className='primary';
 const entries=[];

 const clearPrint=()=>{delete document.body.dataset.printLots;report.hidden=true;report.replaceChildren();};
 const reset=()=>{output.replaceChildren();notice.textContent='';clearPrint();};
 const calculate=(active,at)=>reviewLots({basis,active,lots:entries.map(e=>e.read()),at});
 const printReport=()=>{
  clearPrint();
  const active=getCurrent();if(!active)return;
  const at=new Date().toISOString();
  try{
   const result=calculate(active,at);
   const table=make('table',''),head=table.createTHead().insertRow(),tb=table.createTBody();
   for(const title of ['Lot','Pieces','Recorded decision','Readiness','Production release']){const th=make('th',title);th.scope='col';head.append(th);}
   const allocation=new Map(entries.map(entry=>{const x=entry.read();return [x.id,x.rows];}));
   for(const row of result.lots){
    const tr=tb.insertRow();
    for(const value of [row.lot,row.quantity,row.recorded,row.readiness,row.release])tr.insertCell().textContent=value;
    const details=tb.insertRow().insertCell();details.colSpan=5;
    details.textContent=allocation.get(row.lot).map(r=>r.style+' / '+r.colour+' / '+r.size+': '+r.quantity).join(' · ');
   }
   const unallocated=result.unallocated.reduce((n,r)=>n+r.quantity,0);
   report.append(make('h1','Practice lot readiness report'),make('p',basis.orderId+' · '+basis.revision+' · '+basis.site),make('p','Reviewed at '+at+' (UTC)'),table,make('p','Unallocated pieces: '+unallocated),make('p','Production authorised: 0 pieces. This is not production approval.'));
   report.hidden=false;document.body.dataset.printLots='yes';window.print();
  }catch(error){notice.textContent=error.message;}
 };
 window.addEventListener('beforeprint',()=>{if(document.body.dataset.printLots==='yes'&&!getCurrent())clearPrint();});
 window.addEventListener('afterprint',clearPrint);

 const append=(prior=null)=>{
  if(entries.length>=60)return;
  reset();
  const box=make('fieldset','');box.append(make('legend','Lot '+(entries.length+1)));
  const id=document.createElement('input');id.required=true;id.maxLength=48;id.pattern='[a-zA-Z0-9\\-]+';
  const variants=[],sizeList=make('div',''),addSize=make('button','Add size to lot');addSize.type='button';
  const updateSizes=()=>{
   for(const [i,row] of variants.entries()){row.group.firstChild.textContent='Size row '+(i+1);row.remove.hidden=variants.length<2;}
   addSize.hidden=basis.rows.length<2;addSize.disabled=variants.length>=basis.rows.length;
  };
  const addVariant=(previous=null)=>{
   const group=make('fieldset','');group.append(make('legend',''));
   const sku=document.createElement('select');
   basis.rows.forEach((r,i)=>{const o=make('option',r.style+' / '+r.colour+' / '+r.size+' ('+r.quantity+' checked)');o.value=String(i);sku.append(o);});
   const pieces=document.createElement('input');pieces.type='number';pieces.required=true;pieces.min='1';pieces.step='1';
   if(previous){
    const index=basis.rows.findIndex(r=>['style','colour','size'].every(k=>r[k]===previous[k]));
    if(index===-1)throw Error('This copy contains a size outside the checked PO.');
    sku.value=String(index);pieces.value=String(previous.quantity);
   }else{
    const taken=new Set(variants.map(r=>r.sku.value)),firstFree=basis.rows.findIndex((_,i)=>!taken.has(String(i)));
    if(firstFree>=0)sku.value=String(firstFree);
   }
   const remove=make('button','Remove size');remove.type='button';
   const row={group,sku,pieces,remove};
   remove.addEventListener('click',()=>{variants.splice(variants.indexOf(row),1);group.remove();updateSizes();reset();dirty=true;addSize.focus();});
   variants.push(row);group.append(field('Style / colour / size',sku),field('Pieces',pieces),remove);sizeList.append(group);updateSizes();return sku;
  };
  addSize.addEventListener('click',()=>{if(variants.length<basis.rows.length){reset();dirty=true;addVariant().focus();}});
  if(prior)for(const line of prior.rows)addVariant(line);else addVariant();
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
   const lot=id.value.trim().toUpperCase(), lines=variants.map(({sku,pieces})=>({...basis.rows[Number(sku.value)],quantity:pieces.valueAsNumber}));
   return {id:lot,rows:lines,meeting:decision.value==='Not recorded'?null:{scope:basis,lot,rows:lines,recorded:decision.value,criteria:Object.fromEntries(Object.entries(checks).map(([k,v])=>[k,v.input.value])),condition:decision.value==='Conditional GO'?{limit:limit.valueAsNumber,expires:until.value+'T23:59:59.999+06:00',by:by.value,reason:reason.value}:null}};
  };
  if(prior){
   id.value=prior.id;
   decision.value=prior.meeting?.recorded??'Not recorded';
   for(const [k,v] of Object.entries(checks))v.input.value=prior.meeting?.criteria?.[k]??'Pending';
   const c=prior.meeting?.condition;
   if(c){limit.value=String(c.limit);until.value=c.expires.slice(0,10);by.value=c.by;reason.value=c.reason;}
   sync();
  }
  const entry={box,read};
  remove.addEventListener('click',()=>{entries.splice(entries.indexOf(entry),1);box.remove();dirty=true;entries.forEach((e,i)=>e.box.firstChild.textContent='Lot '+(i+1));reset();run.disabled=!entries.length;add.disabled=false;add.focus();});
  box.append(field('Lot reference',id),sizeList,addSize,field('Recorded decision',decision),...Object.values(checks).map(v=>field(v.label,v.input)),condition,remove);
  entries.push(entry);rows.append(box);run.disabled=false;add.disabled=entries.length>=60;return id;
 };
 form.addEventListener('input',reset);
 add.addEventListener('click',()=>{dirty=true;append()?.focus();});
 let dirty=false;
 form.addEventListener('input',()=>{dirty=true;});
 function showCopies(){
  const active=getCurrent();if(!active)return;
  try{
   const copied=listLotCopies(releaseLocal,basis,active);
   copyList.replaceChildren();
   if(!copied.length)return;
   const selector=document.createElement('select');
   for(const [i,copy] of copied.entries()){const option=make('option','Copy '+(copied.length-i)+' · '+copy.savedAt.slice(0,19).replace('T',' ')+' UTC');option.value=copy.id;selector.append(option);}
   const open=make('button','Open saved lot review');open.type='button';
   open.addEventListener('click',()=>{
    const active=getCurrent();if(!active)return;
    if(dirty&&!window.confirm('Replace the unsaved lot entries with the saved copy?'))return;
    try{
     const record=openLotCopy(releaseLocal,{basis,active,at:new Date().toISOString(),id:selector.value});
     entries.splice(0);rows.replaceChildren();for(const lot of record.lots)append(lot);
     dirty=false;form.requestSubmit(run);notice.textContent='Saved copy opened. Readiness recalculated now.';
    }catch(error){notice.textContent=error.message;}
   });
   copyList.append(field('Saved practice lot reviews',selector),open);
  }catch{notice.textContent='Saved lot reviews are not available in this browser.';}
 }
 form.addEventListener('submit',event=>{
  event.preventDefault();reset();
  const active=getCurrent();if(!active)return;
  try{
   const result=calculate(active,new Date().toISOString());
   const list=make('ul','');
   for(const row of result.lots)list.append(make('li',row.lot+' · '+row.quantity+' pieces · Recorded: '+row.recorded+' · Readiness: '+row.readiness+' · '+row.release+(row.reasons.length?' · '+row.reasons.join(' '):'')));
   const print=make('button','Print lot review');print.type='button';print.addEventListener('click',printReport);
   const save=make('button','Save lot review');save.type='button';
   save.addEventListener('click',()=>{
    const active=getCurrent();if(!active)return;
    try{
     saveLotCopy(releaseLocal,{basis,active,lots:entries.map(e=>e.read()),at:new Date().toISOString(),id:crypto.randomUUID()});
     dirty=false;notice.textContent='New practice copy saved in this browser.';showCopies();
    }catch(error){notice.textContent=error.message;}
   });
   output.append(make('h3','Lot results'),list,make('p','Unallocated pieces: '+result.unallocated.reduce((n,r)=>n+r.quantity,0)),make('p','Production authorised: '+result.productionAuthorised+' pieces.'),print,save);
  }catch(error){notice.textContent=error.message;}
 });
 form.append(rows,add,run);root.append(form,notice,output,copyList);append();showCopies();
 return reset;
}
