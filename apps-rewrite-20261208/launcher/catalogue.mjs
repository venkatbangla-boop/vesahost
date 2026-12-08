import {releaseLocal,releaseSession,onReleaseStorage} from "../release-store.mjs";
import {readManualHandoff} from '../order/manual-handoff.mjs';
import {transferKey} from '../order/practice.mjs';
const base=new URL('../',import.meta.url), key='vesa.rewrite.launcher.v2:'+base.pathname;
const goods=['Planning & production','Product & quality','Shipment & finance','Buyers & suppliers','Games'];
const po='order/manual.html';
const icons={"po": "purchase-order", "tna": "tna", "ppm": "ppm", "production": "production-tracker", "capacity": "factory-capacity", "fabric": "fabric-trims", "sampling": "sampling-approval", "tech": "tech-pack-spec", "development": "product-development", "artwork": "label-artwork-approval", "inspection": "aql", "packing": "packing-container", "shipment": "shipment-documentation", "freight": "freight-booking", "costing": "costing", "payment": "lc-payment", "claims": "claims-disputes", "vendor": "factory-vendor", "supplier": "fabric-supplier-comparison", "crm": "buyer-crm", "chess": "chess-360"};
export const catalog=[
 ['po','Purchase Order',po,0,'Match factory quantities with the order by style, colour and size.','po desk purchase order order sheet quantity ratio po check'],
 ['tna','Time & Action','tna/index.html',0,'Plan dates, enter actuals and compare recovery options.','tna t&a time and action order dates po schedule order dates and plan an order critical path ஆர்டர் தேதிகள் ஆர்டர் திட்டம்'],
 ['ppm','Pre-production Meeting','ppm/index.html',0,'Review approvals and readiness before cutting.','ppm meeting cutting release preproduction meeting பிபிஎம்'],
 ['production','Production Tracker','production/checked.html',0,'Match production transfers from one stage to the next.','production transfer cutting sewing balance output',true],
 ['capacity','Factory Capacity','capacity/checked.html',0,'Compare the proposed load with the pieces available.','capacity plan line availability factory line',true],
 ['fabric','Fabric & Trims','materials/checked.html',1,'Check material lots, allocations and QA evidence.','fabric and trims material bom allocation procurement துணி',true],
 ['sampling','Sampling & Approval','sampling/checked.html',1,'Track physical samples and their review history.','sample approvals pp sample fit sample development',true],
 ['tech','Tech Pack & Spec','tech/checked.html',1,'Freeze specifications by PO, style, colour and size.','tech pack specification measurements tolerances',true],
 ['development','Product Development','development/checked.html',1,'Save a concept or reuse selected generic details.','product concept design board garment development'],
 ['artwork','Label & Artwork','artwork/checked.html',1,'Review barcode, scan and artwork evidence separately.','barcode label artwork print approval',true],
 ['inspection','Carton Inspection','inspection/checked.html',1,'Record opened cartons and prepare an inspection report.','aql inspection carton check verify cartons check cartons print inspection report quality ஆய்வு கார்ட்டன் சரிபார்','pack'],
 ['packing','PO vs Packing List Check','packing/checked.html',2,'Match packed pieces by style, colour and size.','po vs packing list packing compare packing list comparison compare packing list packing and container பேக்கிங் லிஸ்ட் ஒப்பீடு பேக்கிங் ஒப்பீடு',true],
 ['shipment','Shipment Documents','shipment/checked.html',2,'Keep declared shipment and document evidence separate.','shipment documentation packing list invoice gate in documents வணிக கப்பல்','pack'],
 ['freight','Freight Quote & Booking','freight/checked.html',2,'Compare freight rates, validity and cutoffs.','freight carrier booking rate vgms',true],
 ['costing','Costing','costing/checked.html',2,'Compare costs per ordered or saleable piece.','cost factory quote costing cost cm commission private',true],
 ['payment','LC & Payment','payment/checked.html',2,'Review a practice balance without moving funds.','letter of credit lc payment bank maturity',true],
 ['claims','Claims & Disputes','claims/checked.html',2,'Follow dated agreements and receipts; keep past reviews.','claims disputes settlement credit note',true],
 ['vendor','Factory & Vendor','vendor/checked.html',3,'Check evidence for the exact physical site.','vendor factory supplier capability onboarding certificate'],
 ['supplier','Fabric & Supplier Comparison','supplier/checked.html',3,'Compare like-for-like fabric quotes.','fabric supplier comparison textile quote moq'],
 ['crm','Buyer CRM','crm/checked.html',3,'Track fictional accounts without sending messages.','buyer contacts crm lead follow up buyers'],
 ['chess','Chess Beast','chess/index.html',4,'Play locally, save and replay verified moves.','chess game practice சதுரங்கம்']
];
const norm=s=>s.normalize('NFKC').toLocaleLowerCase('en').trim().replace(/\s+/g,' ');
const exact=new Map([
 ['packing list','shipment'],['po vs packing list','packing'],['po schedule','tna'],['order dates','tna'],
 ['verify cartons','inspection'],['print inspection report','inspection'],['ஆர்டர் தேதிகள்','tna'],['பேக்கிங் லிஸ்ட் ஒப்பீடு','packing']
]);
export function matching(query,category=''){
 const q=norm(query),tokens=q.split(' ').filter(Boolean),pin=exact.get(q);
 return catalog.filter(([id,title,route,g,desc,terms])=>(category===''||String(g)===category)&&
  (!q||(pin?id===pin:tokens.every(t=>norm(id+' '+title+' '+terms).includes(t)))));
}
const el=id=>document.getElementById(id),make=(tag,text='')=>Object.assign(document.createElement(tag),{textContent:String(text)});
const search=el('search'),category=el('category');
category.append(new Option('All apps',''),...goods.map((g,i)=>new Option(g,String(i))));
function load(){
 let prior={};try{prior=JSON.parse(releaseSession.getItem(key)??'{}');}catch{}
 const query=new URL(location.href).searchParams;
 if(query.has('q')||query.has('group'))prior={q:query.get('q')??'',group:query.get('group')??''};
 search.value=typeof prior.q==='string'?prior.q.slice(0,100):'';
 category.value=category.querySelector('option[value="'+(['0','1','2','3','4'].includes(prior.group)?prior.group:'')+'"]')?.value??'';
}
function persist(){
 const url=new URL(location.href),q=search.value.trim(),g=category.value;
 if(q)url.searchParams.set('q',q);else url.searchParams.delete('q');
 if(g)url.searchParams.set('group',g);else url.searchParams.delete('group');
 history.replaceState(null,'',url);
 try{releaseSession.setItem(key,JSON.stringify({q,group:g}));}catch{}
}
function openScope(){
 try{const entry=JSON.parse(releaseSession.getItem(transferKey)??'null');
  return entry?.kind==='manual-po'?readManualHandoff(releaseLocal,entry.sourceCheckId):null;
 }catch{return null;}
}
function grid(entries){
 const scope=openScope();
 el('apps').replaceChildren(...entries.map(([id,title,target,g,desc,terms,needs])=>{
  const article=make('article');article.className='app';article.dataset.app=id;
  const badge=make('span',goods[g]);badge.className='tag';
  const h=make('h2',title),p=make('p',desc),a=make('a','Open '+title);
  const icon=make('img');icon.className='app-icon';icon.src=new URL('assets/'+icons[id]+'.webp',base);icon.alt='';icon.width=144;icon.height=144;icon.decoding='async';
  const art=make('span');art.className='app-art';art.append(icon);
  a.href=new URL(target,base);
  const caption=needs==='pack'?'Requires a matching packing check':needs?(scope?'Current checked PO available':'Requires a checked PO'):'';
  if(caption){const hint=make('small',caption);hint.id='hint-'+id;a.setAttribute('aria-describedby',hint.id);article.append(art,badge,h,p,hint,a);}
  else article.append(art,badge,h,p,a);
  return article;
 }));
}
function render(){
 const entries=matching(search.value,category.value);grid(entries);el('count').textContent=entries.length+' '+(entries.length===1?'app':'apps');
 el('empty').hidden=!!entries.length;el('clear').hidden=!search.value&&!category.value;
}
function clear(){search.value=category.value='';persist();render();search.focus();}
el('filters').addEventListener('submit',e=>{e.preventDefault();persist();render();if(matching(search.value,category.value).length===1)el('apps').querySelector('a').focus();});
search.addEventListener('input',()=>{persist();render();});category.addEventListener('change',()=>{persist();render();});
for(const id of ['clear','show-all'])el(id).addEventListener('click',clear);
window.addEventListener('pageshow',()=>{load();render();});
window.addEventListener('popstate',()=>{load();render();});
load();render();
