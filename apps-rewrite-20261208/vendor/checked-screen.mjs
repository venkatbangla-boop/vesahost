import {releaseLocal,releaseSession,onReleaseStorage} from "../release-store.mjs";
import {vendorKey,kinds,categories,listVendorDeclarations,addVendorEvidence,vendorReview,saveVendorReview,listVendorReviews,openVendorReview,vendorRows} from './evidence.mjs';
import {vendorWorkbook} from './checked-workbook.mjs';
const el=id=>document.getElementById(id),v=id=>el(id).value.trim();
const node=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:String(text)});
const options=(id,values)=>el(id).replaceChildren(...values.map(x=>new Option(x)));
el('category').append(new Option('Choose category',''),...categories.map(x=>new Option(x)));options('kind',kinds);
let pending=null,copy=null;
const scope=()=>({vendor:v('vendor'),site:v('site'),category:v('category'),cutoff:v('cutoff')});
function clear(){pending=copy=null;el('result').hidden=el('report').hidden=true;el('summary').replaceChildren();}
function layout(){
 const type=v('kind'),decl=type===kinds[0],review=type===kinds[1];
 el('pieces-field').hidden=!decl;el('declaration-field').hidden=!review;el('issuer-field').hidden=el('expiry-field').hidden=decl||review;
 el('result-field').hidden=decl;
 if(review){
  let options=[];try{options=listVendorDeclarations(releaseLocal,scope());}catch{}
  el('declaration').replaceChildren(new Option('Choose a saved declaration',''),...options.map(e=>new Option('#'+e.id+' · '+e.at+' · '+e.pieces.toLocaleString('en')+' pieces',e.id)));
 }
 options('result-choice',review?['Reviewed in practice','Withdrawn']:['Document only','Issuer evidence recorded','Withdrawn']);
}
function history(version=null){
 const rows=listVendorReviews(releaseLocal);
 el('copies').replaceChildren(...rows.map(r=>new Option('Review '+r.version+' · '+r.site+' / '+r.cutoff,r.version)));
 if(rows.length)el('copies').value=String(version??rows.at(-1).version);
 el('history').hidden=!rows.length;
}
function list(id,rows){el(id).replaceChildren(...rows.map(([k,value])=>{const d=node('div');d.append(node('dt',k),node('dd',value));return d;}));}
function render(s,version=null){
 list('review',vendorRows(s,true));el('version').textContent=version?'Saved historical review '+version:'Unsaved site review';
 el('freeze').hidden=!!version;el('preview').hidden=!version;el('result').hidden=false;el('result-title').focus();
}
async function locked(fn){
 el('notice').textContent='';
 try{if(!navigator.locks)throw Error('This browser cannot save reviews safely.');await navigator.locks.request('vesa-vendor-evidence',fn);}
 catch(e){el('notice').textContent=e.message;}
}
try{history();layout();}catch(e){el('notice').textContent=e.message;}
el('kind').addEventListener('change',layout);
el('form').addEventListener('input',event=>{clear();if(event.target.id!=='cutoff')layout();});
el('event').addEventListener('submit',e=>{
 e.preventDefault();const input={...scope(),kind:v('kind'),ref:v('ref'),at:v('at'),known:v('known'),pieces:v('pieces'),declaration:v('declaration'),issuer:v('issuer'),expiry:v('expiry'),result:v('result-choice')};
 locked(()=>{const id=addVendorEvidence(releaseLocal,input);clear();el('event').reset();layout();el('notice').textContent='Evidence '+id+' saved. No buyer acceptance or capacity booking.';});
});
el('form').addEventListener('submit',e=>{
 e.preventDefault();clear();el('notice').textContent='';
 try{const input=scope(),s=vendorReview(releaseLocal,input);pending={input,eventCount:s.eventCount};render(s);}
 catch(err){el('notice').textContent=err.message;}
});
el('freeze').addEventListener('click',()=>{
 if(!pending)return;const p=pending;
 locked(()=>{if(pending!==p)return;const version=saveVendorReview(releaseLocal,p.input,p.eventCount);pending=null;copy=openVendorReview(releaseLocal,version);history(version);render(copy.snap,version);});
});
el('open').addEventListener('click',()=>{
 clear();el('notice').textContent='';
 try{copy=openVendorReview(releaseLocal,Number(v('copies')));const s=copy.snap;for(const k of ['vendor','site','category'])el(k).value=s.scope[k];el('cutoff').value=s.cutoff;render(s,copy.version);}
 catch(e){el('notice').textContent=e.message;}
});
el('preview').addEventListener('click',()=>{if(copy){list('summary',vendorRows(copy.snap));el('report').hidden=false;el('report-title').focus();}});
const ready=()=>copy&&!el('report').hidden;
el('print').addEventListener('click',()=>{if(ready())window.print();});
el('excel').addEventListener('click',()=>{
 if(!ready())return;const url=URL.createObjectURL(new Blob([vendorWorkbook(copy.snap)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'}));
 const a=document.createElement('a');a.href=url;a.download='VESA-practice-vendor-summary.xlsx';a.click();setTimeout(()=>URL.revokeObjectURL(url),30000);
});
window.addEventListener('beforeprint',()=>{if(!ready())el('report').hidden=true;});
onReleaseStorage(e=>{if([vendorKey,null].includes(e.key))try{
 if(pending){clear();el('notice').textContent='Vendor evidence changed. Run the review again.';}
 if(copy&&!listVendorReviews(releaseLocal).some(r=>r.version===copy.version))clear();history(copy?.version);
}catch(err){clear();el('notice').textContent=err.message;}});
