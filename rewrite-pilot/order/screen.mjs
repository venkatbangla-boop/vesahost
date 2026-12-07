import {compareOrder, compareAcknowledgment, factoryQuantities} from './order.mjs';

import {freezeCheck, reopenCheck, makePlanningReference} from './snapshot.mjs';

import {practiceRow as practice, practiceOrder, transferKey} from './practice.mjs';

import {factoryWorkbook} from './factory-xlsx.mjs';

const el = id => document.getElementById(id);
const order = practiceOrder();
const expected = order.rows;
const ack = {...order,revision:'R1'};
const storeKey = 'vesa.rewrite.practice.po.v1';
let checked = null;

function checkedResult(rows) {
  const check = compareOrder(expected, rows);
  return {rows,check,scope:order,current:true};
}
function show(result) {
  checked = result;
  el('report').hidden = true;
  el('plan-link').hidden=true;
  el('result').hidden = false;
  const matched = result.check.status === 'Quantities match';
  el('summary').textContent = result.check.status;
  el('summary').classList.toggle('good',matched);
  el('differences').replaceChildren(...result.check.differences.map(x=>{
    const li=document.createElement('li');
    li.textContent=x.size+' · '+(x.difference>0?'+':'')+x.difference+' pieces (PO '+x.planned+', entered '+x.actual+')';
    return li;
  }));
  el('ack').textContent=compareAcknowledgment(result.scope,ack);
  el('source-revision').textContent=result.scope.revision;
  el('historical').hidden=result.current;
  el('save').hidden=!result.current;
  el('prepare-print').hidden=!matched||!result.current;
  el('result-title').focus();
}
function records() {
  const value=JSON.parse(localStorage.getItem(storeKey)??'[]');
  if (!Array.isArray(value)) throw new Error('Unreadable copies');
  return value;
}
function updateSaved() {
  try {
    const list=records();
    el('saved-card').hidden = list.length===0;
    el('saved-list').replaceChildren(...list.map((copy,i)=>{
      const li=document.createElement('li');
      const button=document.createElement('button');
      button.type='button';
      button.textContent='Open copy '+(i+1)+(copy?.format===2?' · '+copy.revision:'');
      button.addEventListener('click',()=>{
        try{
          if(copy?.format===2){
            const saved=reopenCheck(copy);
            const current=makePlanningReference(saved,order).state!=='Out of date';
            if(saved.draft.length!==2||saved.draft[0].size!=='M'||saved.draft[1].size!=='L') throw new Error('Invalid practice copy');
            if(current){el('m').value=saved.draft[0].quantity;el('l').value=saved.draft[1].quantity;}
            show({rows:saved.draft,check:saved.check,current,scope:{orderId:saved.orderId,revision:saved.revision,site:saved.site,rows:saved.original}});
            enablePlan(copy);
            return;
          }
          if(!Number.isInteger(copy?.m)||!Number.isInteger(copy.l)||copy.m<0||copy.l<0||copy.m>999999||copy.l>999999) throw new Error('Invalid copy');
          el('m').value=copy.m;
          el('l').value=copy.l;
          show(checkedResult([practice('M',copy.m),practice('L',copy.l)]));
        }catch{el('notice').textContent='This copy could not be opened.';}
      });
      li.append(button);
      return li;
    }));
  }catch{el('notice').textContent='Saved copies are unavailable in this browser.';}
}
el('quantities').addEventListener('submit',event=>{
  event.preventDefault();
  try{show(checkedResult([practice('M',el('m').valueAsNumber),practice('L',el('l').valueAsNumber)]));}
  catch(error){el('notice').textContent=error.message;}
});
el('quantities').addEventListener('input',()=>{
  checked=null; el('result').hidden=true; el('report').hidden=true; el('notice').textContent='';
});
el('save').addEventListener('click',()=>{
  if(!checked?.current)return;
  try{
    const old=records();
    const copy=freezeCheck(checked.scope,checked.rows,{id:crypto.randomUUID(),checkedAt:new Date().toISOString()});
    localStorage.setItem(storeKey,JSON.stringify([...old,copy]));
    el('notice').textContent='Checked copy saved in this browser.';
    updateSaved();
    enablePlan(copy);
  }catch{el('notice').textContent='This browser could not save a copy.';}
});
el('prepare-print').addEventListener('click',()=>{
  if(!checked?.current||checked.check.status!=='Quantities match')return;
  el('report-rows').replaceChildren(...factoryQuantities(checked.rows).map(row=>{
    const tr=document.createElement('tr');
    for (const value of [row.style,row.colour,row.size,row.quantity]){
      const td=document.createElement('td');td.textContent=value;tr.append(td);
    }
    return tr;
  }));
  el('report').hidden=false;el('report-title').focus();
});
el('print').addEventListener('click',()=>{if(!el('report').hidden)window.print();});
updateSaved();

function enablePlan(copy){
  if(makePlanningReference(copy,order).reference){
    el('plan-link').hidden=false;
    el('plan-link').onclick=()=>{
      try{
        sessionStorage.setItem(transferKey,JSON.stringify(copy));
        window.location.assign('../tna/');
      }catch{el('notice').textContent='Could not open the draft plan in this browser.';}
    };
  }
}

el('download-excel').addEventListener('click',()=>{
  if(el('report').hidden||!checked?.current||checked.check.status!=='Quantities match')return;
  try{
    const bytes=factoryWorkbook(checked.rows,{orderId:checked.scope.orderId,revision:checked.scope.revision,practice:true});
    const url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
    const link=document.createElement('a');link.href=url;link.download=checked.scope.orderId+'-'+checked.scope.revision+'-factory-quantities.xlsx';
    document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
  }catch(error){el('notice').textContent=error.message;}
});
