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
