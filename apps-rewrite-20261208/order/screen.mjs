import {releaseLocal,releaseSession,onReleaseStorage} from "../release-store.mjs";
import {allocateRatios} from './ratio.mjs';
import {maxBackupBytes,writeCheckedBackup,readCheckedBackup} from './backup.mjs';
import {compareOrder, compareAcknowledgment, factoryQuantities} from './order.mjs';

import {freezeCheck, reopenCheck, makePlanningReference} from './snapshot.mjs';

import {practiceRow as practice, practiceOrder, currentPracticeOrder, reviewNextRevision, transferKey, revisionKey} from './practice.mjs';

import {factoryWorkbook} from './factory-xlsx.mjs';

import {readQuantityWorkbook} from './read-xlsx.mjs';

const el = id => document.getElementById(id);
const order = currentPracticeOrder(releaseLocal);
const expected = order.rows;
const ack = {...practiceOrder(),revision:'R1'};
const storeKey = 'vesa.rewrite.practice.po.v1';
let checked = null;
el('active-version').textContent='Navy · '+order.orderId+' · Buyer revision '+order.revision;
el('expected-m').textContent=order.rows[0].quantity;
el('expected-l').textContent=order.rows[1].quantity;
el('print-scope').textContent='Practice only · '+order.orderId+' · '+order.revision;
el('review-next').hidden=order.revision==='R3';
el('revision-note').textContent=order.revision==='R3'?'R3 is current. Earlier copies remain in history.':'R3 keeps 60 pieces but shifts five from L to M.';
function guardRevision(){
 if(currentPracticeOrder(releaseLocal).revision===order.revision)return true;
 imported=null;
 el('quantities').hidden=true;
 el('import-details').hidden=true;
 el('report').hidden=true;
 el('save').hidden=true;
 el('plan-link').hidden=true;
 el('prepare-print').hidden=true;
 el('notice').textContent='Practice revision changed in another tab. Reload to check the current PO.';
 return false;
}
onReleaseStorage(event=>{if(event.key===revisionKey)guardRevision();});
window.addEventListener('beforeprint',guardRevision);
el('review-next').addEventListener('click',()=>{
 try{if(reviewNextRevision(releaseLocal))window.location.reload();}
 catch{el('notice').textContent='This browser could not record the revision.';}
});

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
  const value=JSON.parse(releaseLocal.getItem(storeKey)??'[]');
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
            const current=makePlanningReference(saved,currentPracticeOrder(releaseLocal)).state!=='Out of date'&&guardRevision();
            if(saved.draft.length!==2||saved.draft[0].size!=='M'||saved.draft[1].size!=='L') throw new Error('Invalid practice copy');
            if(current){el('m').value=saved.draft[0].quantity;el('l').value=saved.draft[1].quantity;}
            show({rows:saved.draft,check:saved.check,current,scope:{orderId:saved.orderId,revision:saved.revision,site:saved.site,rows:saved.original}});
            enablePlan(copy);
            return;
          }
          if(!Number.isInteger(copy?.m)||!Number.isInteger(copy.l)||copy.m<0||copy.l<0||copy.m>999999||copy.l>999999) throw new Error('Invalid copy');
          el('m').value=copy.m;
          el('l').value=copy.l;
          const legacy=practiceOrder(),rows=[practice('M',copy.m),practice('L',copy.l)];
          show({rows,check:compareOrder(legacy.rows,rows),scope:legacy,current:order.revision==='R2'&&guardRevision()});
        }catch{el('notice').textContent='This copy could not be opened.';}
      });
      li.append(button);
      if(copy?.format===2){
        const download=document.createElement('button');
        download.type='button';download.textContent='Download saved copy '+(i+1);
        download.addEventListener('click',()=>{
          try{
            const blob=new Blob([writeCheckedBackup(copy)],{type:'application/octet-stream'});
            const url=URL.createObjectURL(blob),link=document.createElement('a');
            link.href=url;link.download='practice-po-'+copy.revision+'.vesapo';link.click();
            setTimeout(()=>URL.revokeObjectURL(url),1000);
          }catch(error){el('notice').textContent=error.message;}
        });
        li.append(' ',download);
      }
      return li;
    }));
  }catch{el('notice').textContent='Saved copies are unavailable in this browser.';}
}
el('quantities').addEventListener('submit',event=>{
  event.preventDefault();
  if(!guardRevision())return;
  try{show(checkedResult([practice('M',el('m').valueAsNumber),practice('L',el('l').valueAsNumber)]));}
  catch(error){el('notice').textContent=error.message;}
});
el('quantities').addEventListener('input',()=>{
  checked=null; el('result').hidden=true; el('report').hidden=true; el('notice').textContent='';
});
el('save').addEventListener('click',()=>{
  if(!checked?.current||!guardRevision())return;
  try{
    const old=records();
    const copy=freezeCheck(checked.scope,checked.rows,{id:crypto.randomUUID(),checkedAt:new Date().toISOString()});
    releaseLocal.setItem(storeKey,JSON.stringify([...old,copy]));
    el('notice').textContent='Checked copy saved in this browser.';
    updateSaved();
    enablePlan(copy);
  }catch{el('notice').textContent='This browser could not save a copy.';}
});
el('prepare-print').addEventListener('click',()=>{
  if(!checked?.current||checked.check.status!=='Quantities match'||!guardRevision())return;
  el('report-rows').replaceChildren(...factoryQuantities(checked.rows).map(row=>{
    const tr=document.createElement('tr');
    for (const value of [row.style,row.colour,row.size,row.quantity]){
      const td=document.createElement('td');td.textContent=value;tr.append(td);
    }
    return tr;
  }));
  el('report').hidden=false;el('report-title').focus();
});
el('print').addEventListener('click',()=>{if(!el('report').hidden&&guardRevision())window.print();});
updateSaved();

function enablePlan(copy){
  if(guardRevision()&&makePlanningReference(copy,order).reference){
    el('plan-link').hidden=false;
    el('plan-link').onclick=()=>{
      try{
        if(!guardRevision())return;
        releaseSession.setItem(transferKey,JSON.stringify(copy));
        window.location.assign('../tna/');
      }catch{el('notice').textContent='Could not open the draft plan in this browser.';}
    };
  }
}

el('download-excel').addEventListener('click',()=>{
  if(el('report').hidden||!checked?.current||checked.check.status!=='Quantities match'||!guardRevision())return;
  try{
    const bytes=factoryWorkbook(checked.rows,{orderId:checked.scope.orderId,revision:checked.scope.revision,practice:true});
    const url=URL.createObjectURL(new Blob([bytes],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
    const link=document.createElement('a');link.href=url;link.download=checked.scope.orderId+'-'+checked.scope.revision+'-factory-quantities.xlsx';
    document.body.append(link);link.click();link.remove();setTimeout(()=>URL.revokeObjectURL(url),10000);
  }catch(error){el('notice').textContent=error.message;}
});

let importEpoch=0, imported=null, ratioReview=null;
const ratioSizes=Array.from({length:4},(_,i)=>{
 const label=document.createElement('label'),input=document.createElement('input');
 label.textContent='Size '+(i+1);input.required=true;input.maxLength=16;label.append(input);el('ratio-sizes').append(label);return input;
});
function resetRatioOutput(){
 el('ratio-results').replaceChildren();el('ratio-status').textContent='';
}
el('ratio-form').addEventListener('input',resetRatioOutput);
el('ratio-form').addEventListener('submit',event=>{
 event.preventDefault();resetRatioOutput();
 if(!ratioReview||!guardRevision())return;
 try{
  const preview=allocateRatios(ratioReview,ratioSizes.map(input=>input.value));
  el('ratio-results').replaceChildren(...preview.map(row=>{
   const item=document.createElement('li');
   item.textContent=row.style+' · '+row.colour+' · '+row.size+': original '+row.original+' / proposed '+row.proposed;
   return item;
  }));
  el('ratio-status').textContent='Preview only. PO quantities, approvals and T&A are unchanged.';
 }catch(error){el('ratio-status').textContent=error.message;}
});

el('order-file').addEventListener('change',async()=>{
  const epoch=++importEpoch,file=el('order-file').files[0];
  imported=null;ratioReview=null;el('ratio-review').hidden=true;resetRatioOutput();for(const input of ratioSizes)input.value='';el('apply-import').hidden=true;
  if(!file){el('import-status').textContent='';return;}
  el('import-status').textContent='Reading the practice workbook…';
  try{
    if(file.size>5e6)throw new TypeError('Choose an Excel workbook under 5 MB.');
    const result=await readQuantityWorkbook(new Uint8Array(await file.arrayBuffer()));
    if(epoch!==importEpoch)return;
    if(result.type==='ratio-practice'){
     ratioReview=result.rows;el('ratio-review').hidden=false;el('import-status').textContent='Size order needed. Nothing was imported.';return;
    }
    if(result.orderId!==order.orderId||result.revision!==order.revision)throw new TypeError('The workbook is for a different PO or revision.');
    if(result.rows.length!==expected.length||!expected.every(item=>result.rows.some(row=>row.style===item.style&&row.colour===item.colour&&row.size===item.size)))throw new TypeError('This practice order expects only the Navy M and L rows.');
    if(result.rows.some(row=>row.quantity>999999))throw new TypeError('A quantity exceeds this practice form limit.');
    imported=result;
    el('import-status').textContent='Review '+result.orderId+' · '+result.revision+' · '+result.rows.map(row=>row.size+' '+row.quantity).join(' / ')+'. Nothing has changed yet.';
    el('apply-import').hidden=false;
  }catch(error){if(epoch===importEpoch)el('import-status').textContent=error.message;}
});
el('apply-import').addEventListener('click',()=>{
  if(!imported||!guardRevision())return;
  el('m').value=imported.rows.find(row=>row.size==='M').quantity;
  el('l').value=imported.rows.find(row=>row.size==='L').quantity;
  el('quantities').dispatchEvent(new Event('input',{bubbles:true}));
  el('import-status').textContent='Practice quantities applied. Check the order before saving or exporting.';
  el('apply-import').hidden=true;el('m').focus();
});

let candidateBackup=null, backupRequest=0;
el('backup-file').addEventListener('change',async()=>{
 const request=++backupRequest;
 candidateBackup=null;el('restore-backup').hidden=true;el('backup-status').textContent='';
 const file=el('backup-file').files[0];el('backup-file').value='';
 if(!file)return;
 try{
  if(file.size>maxBackupBytes)throw Error('This saved copy is too large.');
  const copy=readCheckedBackup(await file.text());
  if(request!==backupRequest)return;
  candidateBackup=copy;
  el('backup-status').textContent=copy.orderId+' · '+copy.revision+(currentPracticeOrder(releaseLocal).revision!==copy.revision?' · Historical copy. Cannot print or open in T&A.':' · Ready to restore.');
  el('restore-backup').hidden=false;
 }catch(error){if(request===backupRequest)el('backup-status').textContent=error.message;}
});
el('restore-backup').addEventListener('click',()=>{
 if(!candidateBackup)return;
 try{
  const list=records(),copy=candidateBackup,existing=list.find(entry=>entry?.id===copy.id);
  if(existing){
   if(writeCheckedBackup(existing)!==writeCheckedBackup(copy))throw Error('A different copy with this reference already exists. Nothing was replaced.');
   el('backup-status').textContent='This copy is already saved.';
  }else{
   releaseLocal.setItem(storeKey,JSON.stringify([...list,copy]));
   el('backup-status').textContent='Copy restored. Open it from Saved checked copies.';
   updateSaved();
  }
  candidateBackup=null;el('restore-backup').hidden=true;
 }catch(error){el('backup-status').textContent=error.message;}
});

// Do not let the form navigate before its quantity checks have initialized.
el("check-order").disabled=false;
