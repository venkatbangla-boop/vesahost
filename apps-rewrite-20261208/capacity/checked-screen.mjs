import {releaseLocal,releaseSession,onReleaseStorage} from "../release-store.mjs";
import {capacityForPlan} from './to-plan.mjs';
import {transferKey} from '../order/practice.mjs';
import {manualHandoffKey,readManualHandoff} from '../order/manual-handoff.mjs';
import {capacityDates,checkWeeklyCapacity} from './checked.mjs';
import {capacityProposalVersions,openCapacityProposal,saveCapacityProposal} from './checked-copies.mjs';
const el=id=>document.getElementById(id);
const node=(tag,value='')=>Object.assign(document.createElement(tag),{textContent:String(value)});
const n=id=>el(id).valueAsNumber;
const format=value=>value===null?'Unknown':value.toLocaleString('en-US');
const keys=['minutes','downtime','allocated'];
const dayInputs=[];
let candidate=null,basis=null,last=null,dirty=false,saving=false;
try{candidate=JSON.parse(releaseSession.getItem(transferKey)??'null');}catch{}
function guard(){
 const po=candidate?.kind==='manual-po'?readManualHandoff(releaseLocal,candidate.sourceCheckId):null;
 if(!po&&basis){last=null;el('work').hidden=true;el('report').hidden=true;el('notice').textContent='This proposal belongs to an earlier checked PO. Open Capacity from the current PO.';}
 return po;
}
function reset(){last=null;el('report').hidden=true;el('notice').textContent='';}
function makeDays(){
 for(let i=0;i<7;i++){
  const wrap=node('div');wrap.className='day';wrap.setAttribute('role','group');
  const title=node('h3','Day '+(i+1));title.id='day-heading-'+i;wrap.setAttribute('aria-labelledby',title.id);wrap.append(title);
  const labels=['Planned min','Downtime min','Listed pieces'];
  const inputs=Object.fromEntries(keys.map((key,k)=>{
   const input=node('input'),label=node('label',labels[k]);
   input.id='day-'+i+'-'+key;input.type='number';input.min=0;input.max=key==='allocated'?100000000:1440;input.step=1;input.required=true;input.value='0';
   label.htmlFor=input.id;const line=node('div');line.append(label,input);wrap.append(line);return [key,input];
  }));
  dayInputs.push({wrap,title,inputs});el('days').append(wrap);
 }
}
function calendarSummary(){const count=dayInputs.filter(d=>d.inputs.minutes.valueAsNumber>d.inputs.downtime.valueAsNumber).length;el('calendar-summary').textContent='Edit daily entries · '+count+' working '+(count===1?'day':'days');}
function dates(){
 let names=[];try{names=capacityDates(el('start').value);}catch{}
 dayInputs.forEach((item,i)=>item.title.textContent=names[i]??'Day '+(i+1));
 calendarSummary();return names;
}
function showCopies(po){
 try{
  const values=capacityProposalVersions(releaseLocal,po),select=el('saved');
  select.replaceChildren(...values.map(v=>new Option('Proposal '+v.version+' · '+v.line+' · '+v.start,v.version)));
  if(values.length)select.value=values.at(-1).version;
  el('history').hidden=!values.length;
 }catch(error){el('history').hidden=true;el('notice').textContent=error.message;}
}
function inputs(){
 return {line:el('line').value.trim(),start:el('start').value,requested:n('request'),rate:el('rate').value===''?null:n('rate'),
  rateReference:el('rate-ref').value.trim(),basis:el('basis').value,commitmentsKnown:el('known').checked,
  days:dayInputs.map(({inputs})=>Object.fromEntries(keys.map(k=>[k,inputs[k].valueAsNumber])))};
}
function fill(input){
 for(const [id,key] of [['line','line'],['start','start'],['request','requested'],['rate','rate'],['rate-ref','rateReference'],['basis','basis']])el(id).value=input[key]??'';
 el('known').checked=input.commitmentsKnown;
 dayInputs.forEach((d,i)=>keys.forEach(k=>d.inputs[k].value=input.days[i][k]));dates();
}
function render(po,input,version=null,at=null){
 const result=checkWeeklyCapacity(po,input);
 el('report-scope').textContent=[po.orderId,po.revision,po.site,result.line,result.start].join(' · ');
 el('report-version').textContent=version?'Saved proposal '+version+' · '+at.slice(0,16).replace('T',' ')+' UTC':'Unsaved capacity check';
 el('status').textContent=result.state;
 const metrics=[['Rate per 480 minutes',format(result.rate)],['Rate basis',result.basis],['PO pieces',format(result.orderPieces)],['Requested pieces',format(result.requested)],['Capacity (pieces)',format(result.total)],['Listed commitments',format(result.committed)],['Remaining (pieces)',format(result.available)],['Shortfall (pieces)',format(result.shortfall)],['Booking','Not booked']];
 el('metrics').replaceChildren(...metrics.map(([name,value])=>{const g=node('div');g.append(node('dt',name),node('dd',value));return g;}));
 el('report-days').replaceChildren(...result.days.map(d=>{
  const row=node('tr');row.append(...[d.date,format(d.capacity),format(d.allocated),format(d.available)].map(v=>node('td',v)));return row;
 }));
 el('save').hidden=!result.proposalAllowed||!!version;el('open-plan').hidden=!version;last={input,result,version};el('report').hidden=false;el('result-title').focus();
}
basis=guard();
if(basis){
 makeDays();calendarSummary();el('scope').textContent=[basis.orderId,basis.revision,basis.site].join(' · ');
 const pieces=basis.rows.reduce((a,r)=>a+r.quantity,0);el('request').max=pieces;el('request').value=pieces;
 el('work').hidden=false;showCopies(basis);
}
el('start').addEventListener('change',dates);
el('weekdays').addEventListener('click',()=>{
 const current=guard();if(!current)return;const names=dates();
 if(!names.length){el('notice').textContent='Choose the window start date first.';el('start').focus();return;}
 dayInputs.forEach(({inputs},i)=>{const day=new Date(names[i]+'T00:00:00Z').getUTCDay();inputs.minutes.value=day>0&&day<6?480:0;});
 calendarSummary();reset();dirty=true;el('notice').textContent='Weekdays set. Check downtime and commitments before reviewing.';
});
el('entry').addEventListener('input',()=>{dirty=true;calendarSummary();reset();});
el('entry').addEventListener('submit',event=>{
 event.preventDefault();reset();const po=guard();if(!po)return;
 try{render(po,inputs());}catch(error){if(error.message.startsWith('Check planned minutes'))el('calendar-details').open=true;el('notice').textContent=error.message;}
});
el('save').addEventListener('click',async()=>{
 if(saving||!last?.result.proposalAllowed)return;saving=true;const pending=last;
 try{
  if(!navigator.locks)throw Error('Use a browser that can save proposal versions safely.');
  await navigator.locks.request('vesa-capacity-'+basis.sourceCheckId,()=>{
   const po=guard();if(!po||pending!==last)return;
   const at=new Date().toISOString(),version=saveCapacityProposal(releaseLocal,po,pending.input,at);
   dirty=false;showCopies(po);render(po,pending.input,version,at);el('notice').textContent='Proposal '+version+' saved. No capacity booked.';
  });
 }catch(error){el('notice').textContent=error.message;}
 finally{saving=false;}
});
el('open-saved').addEventListener('click',()=>{
 const po=guard();if(!po)return;
 if(dirty&&!window.confirm('Replace unsaved entries with this proposal?'))return;
 try{
  const copy=openCapacityProposal(releaseLocal,po,Number(el('saved').value));
  fill(copy.input);dirty=false;el('notice').textContent='';render(po,copy.input,copy.version,copy.at);
 }catch(error){el('notice').textContent=error.message;}
});
el('open-plan').addEventListener('click',()=>{
 const po=guard();if(!po||!last?.version)return;
 const check=capacityForPlan(releaseLocal,po,{sourceCheckId:po.sourceCheckId,version:last.version});
 if(!check.version){el('notice').textContent=check.state;return;}
 window.location.assign('../tna/?'+new URLSearchParams({capacity:String(last.version),from:po.sourceCheckId}));
});
el('print').addEventListener('click',()=>{if(guard()&&!el('report').hidden)window.print();});
window.addEventListener('beforeprint',guard);
window.addEventListener('pageshow',guard);
onReleaseStorage(event=>{if(event.key===manualHandoffKey||event.key===null)guard();});
