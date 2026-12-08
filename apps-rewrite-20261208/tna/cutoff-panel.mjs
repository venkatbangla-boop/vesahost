import {releaseLocal,releaseSession,onReleaseStorage} from "../release-store.mjs";
import {cutoffTypes,reviewCutoffs} from './cutoffs.mjs';

const find=id=>document.getElementById(id);
const atLocal=value=>value?value+'+06:00':'';
const showTime=value=>value?.replace('T',' ')??'Not set';
const displayScope=(reference,booking)=>({practice:true,orderId:reference.orderId,revision:reference.revision,site:reference.site,sourceCheckId:reference.sourceCheckId,booking});

export function connectCutoffPanel({getReference,checkScope,onChange=()=>{}}){
 const notice=find('cutoff-notice'), items=find('cutoff-rows');
 let displayed=null, cacheId=null;
 function currentBooking(){
  const booking=find('cutoff-booking').value.trim();
  if(!booking)throw Error('Enter a practice booking reference.');
  const ref=getReference();
  const scope=displayScope(ref,booking);
  return {scope,id:'vesa.clean.cutoffs.v1:'+JSON.stringify(scope)};
 }
 function read(id){
  const raw=JSON.parse(releaseLocal.getItem(id)??'null');
  if(!raw)return {deadlines:{},events:[]};
  if(!Array.isArray(raw.events)||!raw.deadlines)throw Error('Saved shipment evidence could not be reopened.');
  return raw;
 }
 function describe(r){
  const li=document.createElement('li');
  li.textContent=r.label+': '+r.state+' · Cutoff '+showTime(r.cutoff)+(r.evidence?' · Evidence '+showTime(r.evidence.at):'');
  return li;
 }
 function invalidate(){
  displayed=null;cacheId=null;
  items.replaceChildren();notice.textContent='';onChange(null);
  find('report').hidden=true;
 }
 function run(change){
  if(!checkScope())return;
  try{
   const {scope,id}=currentBooking(), data=read(id),asOf=atLocal(find('cutoff-asof').value);
   if(change)change(data,scope);
   const review=reviewCutoffs({scope,...data,asOf});
   if(change)releaseLocal.setItem(id,JSON.stringify(data));
   displayed={review,booking:scope.booking,asOf};cacheId=id;
   items.replaceChildren(...review.rows.map(describe));
   notice.textContent=review.readiness+' · Departure not verified.';
   onChange(displayed);
   find('report').hidden=true;
  }catch(error){invalidate();notice.textContent=error.message;}
 }
 for(const id of ['cutoff-due-type','cutoff-type']){
  find(id).replaceChildren(...Object.entries(cutoffTypes).map(([name,label])=>new Option(label,name)));
 }
 for(const id of ['cutoff-booking','cutoff-asof'])find(id).addEventListener('input',invalidate);
 find('cutoff-review').addEventListener('click',()=>run());
 find('cutoff-due-form').addEventListener('submit',event=>{
  event.preventDefault();
  run(data=>{data.deadlines[find('cutoff-due-type').value]=atLocal(find('cutoff-due-time').value);});
 });
 find('cutoff-evidence-form').addEventListener('submit',event=>{
  event.preventDefault();
  run((data,scope)=>{data.events.push({scope,id:crypto.randomUUID(),type:find('cutoff-type').value,state:find('cutoff-state').value,
   at:atLocal(find('cutoff-at').value),knownAt:atLocal(find('cutoff-known').value),source:find('cutoff-source').value.trim()});});
 });
 onReleaseStorage(event=>{if(displayed&&(event.key===cacheId||event.key===null))invalidate();});
 return {fillReport(){
  find('report-cutoffs').hidden=!displayed;
  if(!displayed)return;
  const {review,booking,asOf}=displayed;
  find('report-cutoff-scope').textContent='Practice booking '+booking+' · Reviewed as of '+showTime(asOf)+' · Departure not verified';
  find('report-cutoff-rows').replaceChildren(...review.rows.map(describe));
 }};
}
