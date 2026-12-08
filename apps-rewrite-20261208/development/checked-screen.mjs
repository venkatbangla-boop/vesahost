import {releaseLocal,releaseSession,onReleaseStorage} from "../release-store.mjs";
import {fabrics,silhouettes,buyers,saveOriginal,saveDerived,listBoards,openBoard,boardShareRows,boardKey} from './checked.mjs';
import {conceptWorkbook} from './concept-workbook.mjs';
const el=id=>document.getElementById(id),val=id=>el(id).value.trim();
const node=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:String(text)});
let current=null,shared=null;
function options(id,list,label){el(id).replaceChildren(new Option(label,''),...list.map(t=>new Option(t)));}
options('buyer',buyers,'Choose buyer');options('fabric',fabrics,'Not selected');options('shape',silhouettes,'Not selected');options('recipient',buyers,'Choose recipient');
function resetReport(){shared=null;el('share').replaceChildren();el('report').hidden=true;}
function list(target,rows){el(target).replaceChildren(...rows.map(([k,v])=>{const d=node('div');d.append(node('dt',k),node('dd',v));return d;}));}
function boards(version=null){
 const available=listBoards(releaseLocal),wanted=String(version??val('boards'));
 el('boards').replaceChildren(...available.map(r=>new Option(r.buyer+' · '+r.id+' / '+r.revision,r.version)));
 if(available.some(r=>String(r.version)===wanted))el('boards').value=wanted;
 el('saved').hidden=!available.length;
}
function display(version){
 const b=openBoard(releaseLocal,version);current={version,b};resetReport();el('recipient').value='';
 el('identity').textContent=[b.buyer,b.id,b.revision].join(' · ');
 list('concept',[['Fabric',b.technical.fabric??'Not selected'],['Silhouette',b.technical.silhouette??'Not selected'],
  ['Review','Pending buyer review'],['Private note',b.privateNote||'None']]);
 options('target',buyers.filter(n=>n!==b.buyer),'Choose different buyer');
 for(const [id,available] of [['copy-fabric',b.technical.fabric],['copy-shape',b.technical.silhouette]]){el(id).checked=false;el(id).disabled=!available;}
 el('copy-form').reset();el('reuse').open=false;el('board').hidden=false;el('board-title').focus();
}
async function save(fn,message){
 try{
  if(!navigator.locks)throw Error('This browser cannot save boards safely.');
  await navigator.locks.request('vesa-development-boards',()=>{
   const version=fn();boards(version);display(version);el('notice').textContent=message;
  });
 }catch(e){el('notice').textContent=e.message;}
}
try{boards();}catch(e){el('notice').textContent=e.message;}
el('new-form').addEventListener('submit',e=>{
 e.preventDefault();const data={buyer:val('buyer'),id:val('style'),revision:val('rev'),fabric:val('fabric'),silhouette:val('shape'),privateNote:val('private')};
 save(()=>saveOriginal(releaseLocal,data),'Concept saved on this device.');
});
el('open-board').addEventListener('click',()=>{try{el('notice').textContent='';display(Number(val('boards')));}catch(e){el('notice').textContent=e.message;}});
el('boards').addEventListener('change',()=>{current=null;el('board').hidden=true;resetReport();});
el('copy-form').addEventListener('submit',e=>{
 e.preventDefault();if(!current)return;
 const prior=current.version,selected=[...(el('copy-fabric').checked?['fabric']:[]),...(el('copy-shape').checked?['silhouette']:[])];
 const target={buyer:val('target'),id:val('new-style'),revision:val('new-rev')};
 save(()=>saveDerived(releaseLocal,prior,selected,target),'Separate draft saved. Nothing shared or approved.');
});
el('recipient').addEventListener('change',resetReport);
el('preview').addEventListener('click',()=>{
 resetReport();el('notice').textContent='';
 try{
  const buyer=val('recipient');
  if(!current||!buyer||buyer!==current.b.buyer)throw Error('Choose the buyer on this saved board.');
  const rows=boardShareRows(current.b,buyer);shared={board:current.b,buyer};
  list('share',rows);el('report').hidden=false;el('report-title').focus();
 }catch(e){el('notice').textContent=e.message;}
});
const ready=()=>shared&&!el('report').hidden;
el('print').addEventListener('click',()=>{if(ready())window.print();});
el('excel').addEventListener('click',()=>{
 if(!ready())return;
 const url=URL.createObjectURL(new Blob([conceptWorkbook(shared.board,shared.buyer)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
 const a=document.createElement('a');a.href=url;a.download='VESA-practice-concept.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
});
window.addEventListener('beforeprint',()=>{if(!ready())resetReport();});
onReleaseStorage(e=>{if([boardKey,null].includes(e.key))try{
 const version=current?.version;boards(version);
 if(version&&!listBoards(releaseLocal).some(b=>b.version===version)){current=null;el('board').hidden=true;resetReport();}
}catch(error){current=null;resetReport();el('board').hidden=true;el('notice').textContent=error.message;}});
