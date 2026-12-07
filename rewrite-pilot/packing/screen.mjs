import {manifestKey,scope,readManifest} from '../manifest/recheck.mjs';
import {practiceOrder,practiceRow} from '../order/practice.mjs';
import {checkPacking} from './check.mjs';
const el=id=>document.getElementById(id);
el('packing').addEventListener('submit',event=>{
 event.preventDefault();
 try{
  const sizeM=el('m').valueAsNumber,sizeL=el('l').valueAsNumber;
  const last=el('gross').value===''?null:Math.round(el('gross').valueAsNumber*1000);
  const cartons=Array.from({length:7},(_,i)=>({id:'Practice-'+i,label:'07',lengthMm:600,widthMm:400,heightMm:300,grossGrams:i===6?last:11000}));
  const packed=cartons.map((box,i)=>({...practiceRow(i===6?'L':'M',i===6?sizeL:Math.floor(sizeM/6)+(i<sizeM%6?1:0)),cartonId:box.id,lineId:'Line-'+i}));
  const result=checkPacking({order:practiceOrder().rows,packed,cartons,
   door:{widthMm:Math.round(el('door-width').valueAsNumber*10),heightMm:Math.round(el('door-height').valueAsNumber*10)},
   payloadGrams:Math.round(el('payload').valueAsNumber*1000),volumeLimitM3:1});
  el('qty').textContent=result.quantities.status;
  el('diff').replaceChildren(...result.quantities.differences.map(row=>{
   const li=document.createElement('li');li.textContent='Size '+row.size+' · '+(row.difference>0?'+':'')+row.difference+' pieces';return li;
  }));
  el('count').textContent=result.physicalCount;
  el('volume').textContent=result.volumeM3.toFixed(3)+' m³ · '+(result.volumeFits?'Within volume limit':'Over volume limit');
  el('weight').textContent=result.payloadState+' · '+result.knownGrossGrams/1000+' kg known'+(result.missingGross?' · '+result.missingGross+' carton weight missing':'');
  el('door').textContent=result.doorState;
  el('disclaimer').textContent=result.statement;
  el('report').hidden=false;el('notice').textContent='';el('result-heading').focus();
 }catch(error){el('report').hidden=true;el('notice').textContent=error.message;}
});
el('packing').addEventListener('input',()=>{el('report').hidden=true;el('notice').textContent='';});
el('print').addEventListener('click',()=>{if(!el('report').hidden)window.print();});

const publish=revision=>localStorage.setItem(manifestKey,JSON.stringify({scope,revision}));
el('send-manifest').addEventListener('click',()=>{
 try{
  const revision=readManifest(localStorage)?.revision===2?2:1;
  publish(revision);location.href='../inspection/?practiceRecheck='+revision;
 }catch{el('manifest-notice').textContent='This browser could not save the practice packing list.';}
});
el('revise-manifest').addEventListener('click',()=>{
 try{publish(2);el('manifest-notice').textContent='Practice packing list R2 is current. Reopen it in Quality Inspection.';}
 catch{el('manifest-notice').textContent='This browser could not save the practice packing list.';}
});
