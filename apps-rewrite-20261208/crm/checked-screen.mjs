import {releaseLocal,releaseSession,onReleaseStorage} from "../release-store.mjs";
import {crmKey,stages,accountList,saveAccount,saveContact,recordEvent,accountReview,crmRows,backupCRM,restoreCRM} from './checked.mjs';
import {crmWorkbook} from './checked-workbook.mjs';
const el=id=>document.getElementById(id),v=id=>el(id).value.trim();
const node=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:String(text)});
const identity=[['person','Fictional name'],['role','Role'],['email','Synthetic email ending in .invalid'],['phone','Fictional phone (optional)'],['source','Private source reference']];
const evidence=[['kind','Evidence type',['Stage update','Local follow-up','Suppress contact']],['at','Effective date','date'],['known','Known date','date'],
 ['ref','Private event reference'],['stage','New stage',stages],['contact','Contact',[]],['due','Local follow-up date','date']];
let report=null;
function fields(root,defs,prefix){
 const o={};for(const [k,label,type] of defs){const p=node('p'),tag=node('label',label),ctrl=node(Array.isArray(type)?'select':'input');
  ctrl.id=prefix+k;tag.htmlFor=ctrl.id;if(Array.isArray(type))ctrl.append(...type.map(n=>new Option(n)));else if(type==='date')ctrl.type='date';else ctrl.maxLength=100;
  p.append(tag,ctrl);el(root).append(p);o[k]=ctrl;
 }return o;
}
const contacts=fields('contact-fields',identity,'c-'),events=fields('event-fields',evidence,'e-');
function layout(){const k=events.kind.value;events.stage.parentElement.hidden=k!=='Stage update';events.contact.parentElement.hidden=k==='Stage update';events.due.parentElement.hidden=k!=='Local follow-up';}
function data(group){return Object.fromEntries(Object.entries(group).map(([k,c])=>[k,c.value.trim()]));}
function clear(){report=null;el('result').hidden=el('report').hidden=true;el('contacts').replaceChildren();el('summary').replaceChildren();}
function accounts(active=null){
 const rows=accountList(releaseLocal),prior=active??Number(v('accounts'));
 el('accounts').replaceChildren(...rows.map(a=>new Option(a.name+' · '+a.country,a.id)));
 if(rows.some(a=>a.id===prior))el('accounts').value=String(prior);
 el('account').hidden=!rows.length;el('new').open=!rows.length;
 el('restore').disabled=!!rows.length;el('backup-file').disabled=!rows.length;
 const matching=rows.length?accountReview(releaseLocal,Number(v('accounts')),'9999-12-31').contacts:[];
 events.contact.replaceChildren(new Option('Choose a contact',''),...matching.map(c=>new Option(c.person+(c.suppressed?' · Suppressed':''),c.id)));
 layout();
}
function list(id,rows){el(id).replaceChildren(...rows.map(([k,val])=>{const d=node('div');d.append(node('dt',k),node('dd',val));return d;}));}
async function save(fn){
 el('notice').textContent='';
 try{if(!navigator.locks)throw Error('This browser cannot save CRM entries safely.');await navigator.locks.request('vesa-practice-crm',fn);}
 catch(e){el('notice').textContent=e.message;}
}
try{accounts();}catch(e){el('notice').textContent=e.message;}
el('accounts').addEventListener('change',()=>{clear();accounts();});
events.kind.addEventListener('change',layout);
el('review').addEventListener('input',clear);
el('account-form').addEventListener('submit',e=>{
 e.preventDefault();const d={name:v('name'),country:v('country')};save(()=>{const id=saveAccount(releaseLocal,d);clear();accounts(id);el('account-form').reset();el('notice').textContent='Practice account saved.';});
});
el('contact-form').addEventListener('submit',e=>{
 e.preventDefault();const id=Number(v('accounts')),d=data(contacts);save(()=>{saveContact(releaseLocal,id,d);clear();accounts(id);el('contact-form').reset();el('notice').textContent='Private practice contact saved. Nothing sent.';});
});
el('event-form').addEventListener('submit',e=>{
 e.preventDefault();const id=Number(v('accounts')),d=data(events);save(()=>{recordEvent(releaseLocal,id,d);clear();accounts(id);el('event-form').reset();layout();el('notice').textContent='Practice evidence saved. Nothing sent.';});
});
el('review').addEventListener('submit',e=>{
 e.preventDefault();clear();el('notice').textContent='';
 try{
  report=accountReview(releaseLocal,Number(v('accounts')),v('cutoff'));
  list('values',[...crmRows(report),['Local follow-up dates',report.followups.join(', ')||'None']]);
  el('contacts').replaceChildren(...report.contacts.map(c=>node('li',[c.person,c.role,c.email,c.phone,c.source,c.suppressed?'Suppressed':'Not sent'].filter(Boolean).join(' · '))));
  el('result').hidden=false;el('result-title').focus();
 }catch(err){el('notice').textContent=err.message;}
});
el('preview').addEventListener('click',()=>{if(report){list('summary',crmRows(report));el('report').hidden=false;el('report-title').focus();}});
const ready=()=>report&&!el('report').hidden;
function download(data,type,name){
 const url=URL.createObjectURL(new Blob([data],{type}));const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
}
el('print').addEventListener('click',()=>{if(ready())window.print();});
el('excel').addEventListener('click',()=>{if(ready())download(crmWorkbook(report),'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet','VESA-practice-buyer-summary.xlsx');});
el('backup-file').addEventListener('click',()=>{try{download(backupCRM(releaseLocal),'application/json','VESA-PRIVATE-practice-crm-backup.json');}catch(e){el('notice').textContent=e.message;}});
el('restore').addEventListener('click',async()=>{
 const f=el('restore-file').files[0];if(!f||f.size>250000){el('notice').textContent='Choose a practice backup under 250 KB.';return;}
 try{const raw=await f.text();save(()=>{const n=restoreCRM(releaseLocal,raw);clear();accounts();el('notice').textContent='Restored '+n+' practice accounts.';});}
 catch(e){el('notice').textContent=e.message;}
});
window.addEventListener('beforeprint',()=>{if(!ready())el('report').hidden=true;});
onReleaseStorage(e=>{if([crmKey,null].includes(e.key))try{clear();accounts();}catch(err){el('notice').textContent=err.message;}});
