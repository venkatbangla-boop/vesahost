import {fixture,scope,validScope,evaluateRecheck,readManifest,manifestKey} from '../manifest/recheck.mjs';
import {checkSampling,practiceInspection} from './review.mjs';
const el=id=>document.getElementById(id);
const get=id=>el(id).valueAsNumber;
el('sampling').addEventListener('submit',event=>{
 event.preventDefault();
 try{
  const result=checkSampling({lot:get('lot'),level:el('level').value,major:get('major'),minor:get('minor')});
  el('plan-result').textContent=result.state+' · '+result.message;
 }catch(error){el('plan-result').textContent=error.message;}
});
el('sampling').addEventListener('input',()=>{el('plan-result').textContent='';});
el('inspect').addEventListener('submit',event=>{
 event.preventDefault();
 try{
  const result=practiceInspection({cartons:[{id:'Navy-07'},{id:'Maroon-07'}],units:get('units'),
   defects:{critical:get('critical'),major:get('occ-major'),minor:get('occ-minor')},
   points:get('points'),outside:get('outside'),packing:el('packing').value});
  const {critical,major,minor}=result.defectOccurrences;
  el('scope').textContent='Practice lot · '+result.cartonCount+' cartons · '+result.units+' pieces checked';
  el('workmanship').textContent=result.workmanship;
  el('occurrences').textContent='Critical '+critical+' · Major '+major+' · Minor '+minor;
  el('measurement').textContent=result.measurements+' · '+result.outside+' of '+result.points+' points';
  el('packing-result').textContent=result.packing;
  el('release').textContent=result.disposition;
  el('notice').textContent='';el('report').hidden=false;el('result-heading').focus();
 }catch(error){el('report').hidden=true;el('notice').textContent=error.message;}
});
el('inspect').addEventListener('input',()=>{el('report').hidden=true;el('notice').textContent='';});
el('print').addEventListener('click',()=>{if(!el('report').hidden)window.print();});

const rev=new URLSearchParams(location.search).get('practiceRecheck');
if(rev!==null){
 el('recheck').hidden=false;
 el('observations').hidden=true;
 const ref={scope,revision:Number(rev)};
 const form=el('carton-form'), status=el('carton-status');
 const current=()=>validScope(ref,readManifest(localStorage));
 const guard=()=>{
  form.hidden=!current();
  if(form.hidden)status.textContent='Packing list changed or is not available. Reopen the current list from Packing.';
  return !form.hidden;
 };
 const items=fixture.map(c=>{
  const box=document.createElement('section'), label=document.createElement('label'), input=document.createElement('input');
  input.type='checkbox';input.disabled=c.opened;input.style.width='auto';
  label.append(input,' '+c.colour+' '+c.label+' · '+c.m+' M / '+c.l+' L'+(c.opened?' · Already opened':''));
  const counts=document.createElement('div');counts.className='pairs';counts.hidden=true;
  const quantities=['m','l'].map(size=>{
   const unit=document.createElement('input'), title=document.createElement('label');
   unit.type='number';unit.min='0';unit.max=String(c[size]);unit.value='0';unit.required=true;unit.disabled=true;
   title.append(c.colour+' '+c.label+' · '+size.toUpperCase()+' checked',unit);counts.append(title);
   return unit;
  });
  input.addEventListener('change',()=>{counts.hidden=!input.checked;for(const q of quantities)q.disabled=!input.checked;});
  box.append(label,counts);el('carton-list').append(box);
  return {c,input,quantities};
 });
 form.addEventListener('input',()=>{if(guard())status.textContent='';});
 form.addEventListener('submit',event=>{
  event.preventDefault();if(!guard())return;
  const chosen=items.filter(x=>x.input.checked);
  try{
   const result=evaluateRecheck(chosen.map(x=>x.c.id),chosen.map(x=>({id:x.c.id,m:x.quantities[0].valueAsNumber,l:x.quantities[1].valueAsNumber})));
   status.textContent='Packing list R'+ref.revision+' · '+result.available+' available. '+result.message.replace(/^\d+ available\. /,'');
  }catch(error){status.textContent=error.message;}
 });
 window.addEventListener('storage',event=>{if(event.key===manifestKey)guard();});
 window.addEventListener('pageshow',guard);guard();
}
