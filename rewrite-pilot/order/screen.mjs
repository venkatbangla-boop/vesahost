import {compareOrder, compareAcknowledgment, factoryQuantities} from './order.mjs';

const el = id => document.getElementById(id);
const practice = (size, quantity) => ({style:'Practice tee',colour:'Navy',size,quantity});
const expected = [practice('M',30),practice('L',30)];
const order = {orderId:'PRACTICE-01',revision:'R2',site:'Practice factory',rows:expected};
const ack = {...order,revision:'R1'};
const storeKey = 'vesa.rewrite.practice.po.v1';
let checked = null;

function checkedResult(rows) {
  const check = compareOrder(expected, rows);
  return {rows,check};
}
function show(result) {
  checked = result;
  el('report').hidden = true;
  el('result').hidden = false;
  const matched = result.check.status === 'Quantities match';
  el('summary').textContent = result.check.status;
  el('summary').classList.toggle('good',matched);
  el('differences').replaceChildren(...result.check.differences.map(x=>{
    const li=document.createElement('li');
    li.textContent=x.size+' · '+(x.difference>0?'+':'')+x.difference+' pieces (PO '+x.planned+', entered '+x.actual+')';
    return li;
  }));
  el('ack').textContent=compareAcknowledgment(order,ack);
  el('prepare-print').hidden=!matched;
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
      button.textContent='Open copy '+(i+1);
      button.addEventListener('click',()=>{
        try{
          if(!Number.isInteger(copy.m)||!Number.isInteger(copy.l)||copy.m<0||copy.l<0||copy.m>999999||copy.l>999999) throw new Error('Invalid copy');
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
  if(!checked)return;
  try{
    const old=records();
    localStorage.setItem(storeKey,JSON.stringify([...old,{m:checked.rows[0].quantity,l:checked.rows[1].quantity}]));
    el('notice').textContent='Checked copy saved in this browser.';
    updateSaved();
  }catch{el('notice').textContent='This browser could not save a copy.';}
});
el('prepare-print').addEventListener('click',()=>{
  if(checked?.check.status!=='Quantities match')return;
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
