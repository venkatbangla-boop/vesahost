import {draftSpec,draftReport} from './spec.mjs';
const el=id=>document.getElementById(id);
const scope={practice:true,orderId:'PRACTICE-01',poRevision:'R2',specRevision:'V2',style:'Practice tee'};
function makeReport(rows){
 try{
  const report=draftReport(draftSpec({scope,rows,reference:{...scope,specRevision:'V1'}}));
  el('status').textContent=report.rows.length.toLocaleString('en-US')+' measurement '+(report.rows.length===1?'row':'rows');
  el('reference').textContent='Prior spec V1: '+report.reference;
  el('rows').replaceChildren(...report.rows.map(row=>{
   const tr=document.createElement('tr');
   for(const field of row){const td=document.createElement('td');td.textContent=field;tr.append(td);}
   return tr;
  }));
  el('notice').textContent='';el('report').hidden=false;el('report-title').focus();
 }catch(error){el('report').hidden=true;el('notice').textContent=error.message;}
}
el('spec').addEventListener('submit',event=>{
 event.preventDefault();
 makeReport([{point:el('point').value,size:el('size').value,unit:el('unit').value,value:el('value').valueAsNumber,tolerance:el('tolerance').valueAsNumber}]);
});
el('spec').addEventListener('input',()=>{el('report').hidden=true;el('notice').textContent='';});
el('long').addEventListener('click',()=>makeReport(Array.from({length:1500},(_,i)=>({point:'Practice point '+(i+1),size:'M',unit:'cm',value:52,tolerance:.5}))));
el('print').addEventListener('click',()=>{if(!el('report').hidden)window.print();});
