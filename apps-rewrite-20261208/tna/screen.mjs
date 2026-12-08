import {releaseLocal,releaseSession,onReleaseStorage} from "../release-store.mjs";
import {connectSampleContext} from '../sampling/workflow-context.mjs';
import {connectMaterialContext} from '../materials/workflow-context.mjs';
import {connectMovementContext} from '../production/movement-context.mjs';
import {connectCapacityContext} from './capacity-context.mjs';
import {connectFreightCompare} from './freight-compare.mjs';
import {currentPracticeOrder,transferKey,revisionKey} from '../order/practice.mjs';
import {manualHandoffKey,readManualPlanningInputs,resolvePracticeTransfer} from '../order/manual-handoff.mjs';
import {saveRecovery,readRecoveries} from './recovery-copies.mjs';
import {connectCutoffPanel} from './cutoff-panel.mjs';
import {buildDraftPlan,sewingDays} from './plan.mjs';
import {addCompletion,compareActuals,compareRecovery,departureStatus,compareCapacityForecast} from './progress.mjs';
import {makePlanCopy,putPlanCopy,planCopies,validateCopy,reportRows} from './copies.mjs';
const el=id=>document.getElementById(id);
const active=currentPracticeOrder(releaseLocal);
const ppmKey='vesa.rewrite.practice.ppm-reference.v1';
const invalidatePpm=()=>{try{releaseSession.removeItem(ppmKey);}catch{}};
let saved=null, reference=null, baseline=null, forecast=null, events=[];
invalidatePpm();
try{
  const candidate=JSON.parse(releaseSession.getItem(transferKey)??'null');
  if(candidate){
    reference=resolvePracticeTransfer(releaseLocal,candidate,active);
    if(!reference)el('notice').textContent='Out of date. Return to the purchase order to check the current revision.';
    else{
      saved=candidate;
      el('basis').textContent=reference.orderId+' · '+reference.revision+' · '+reference.site+' · '+reference.rows.reduce((sum,row)=>sum+row.quantity,0)+' pieces';
      el('work').hidden=false;el('start-guide').hidden=true;
    }
  }
}catch{el('notice').textContent='Could not open the PO reference. Return to the purchase order.';}

connectCapacityContext();connectMovementContext();connectMaterialContext();connectSampleContext();

function currentScope(){
  if(!reference)return false;
  try{if(resolvePracticeTransfer(releaseLocal,saved,currentPracticeOrder(releaseLocal))?.sourceCheckId===reference.sourceCheckId)return true;}catch{}
  invalidatePpm();
  for(const id of ['work','results','actuals','recovery','cutoffs','report','plan-history','recovery-history'])el(id).hidden=true;
  el('start-guide').hidden=false;
  el('notice').textContent=saved?.kind==='manual-po'?'This plan uses an earlier checked PO. Recheck the current PO before planning.':'This plan uses an earlier PO revision. Recheck the current PO before planning.';
  return false;
}
onReleaseStorage(event=>{if(event.key===revisionKey||event.key===manualHandoffKey||event.key===null)currentScope();});
window.addEventListener('beforeprint',currentScope);
const dayNames=['Sun','Mon','Tue','Wed','Thu','Fri','Sat'];
const defaultDays=[1,2,3,4,5];
const dayControls=dayNames.map((name,index)=>{
  const label=document.createElement('label'), checkbox=document.createElement('input');
  checkbox.type='checkbox';checkbox.style.width='auto';checkbox.checked=defaultDays.includes(index);
  label.style.display='inline-block';label.style.marginRight='.6rem';label.append(checkbox,' '+name);
  el('factory-days').append(label);return checkbox;
});
function restoreCalendar(calendar){
  for(const [index,checkbox] of dayControls.entries())checkbox.checked=(calendar?.weekdays??defaultDays).includes(index);
  el('closure').value=calendar?.closures?.[0]??'';
}
function calendarLabel(plan){
  const {weekdays=defaultDays,closures=[]}=plan.calendar??{};
  return weekdays.map(day=>dayNames[day]).join(', ')+(closures.length?' (closed '+closures.join(', ')+')':' (no closure entered)');
}
function milestones(pieces,rate){
  const task=(id,label,days,...after)=>({id,label,days,after});
  return [task('procure','Book fabric and trims',2),task('pre','Prepare samples',2),
    task('fabric','Fabrication and fabric checks',3,'procure'),task('trim','Receive and check trims',2,'procure'),
    task('seal','Review and seal sample',1,'pre'),task('ready','Pre-production quality review',1,'fabric','trim','seal'),
    task('cut','Cutting',1,'ready'),task('sew','Sewing',sewingDays(pieces,rate),'cut'),
    task('finish','Finishing and packing',2,'sew'),task('inspect','Final inspection',1,'finish'),
    task('docs','Prepare shipment and customs documents',2,'ready'),task('cargo','Customs and cargo readiness',1,'inspect','docs'),
    task('close','Gate-in, VGM and container close',1,'cargo'),task('ship','Planned departure',1,'close')];
}
function recalculate(eventsForActuals,rate=el('rate').value===''?null:el('rate').valueAsNumber){
  const known=eventsForActuals.reduce((last,event)=>event.known>last?event.known:last,'0001-01-01');
  const reported=baseline?Object.fromEntries(compareActuals(baseline,eventsForActuals,{asOf:known}).filter(task=>task.actual).map(task=>[task.id,task.actual.actual])):{};
  const input=saved?.kind==='manual-po'?readManualPlanningInputs(releaseLocal,saved.sourceCheckId):{saved,active};
  if(!input)throw Error('This plan uses an earlier checked PO. Recheck the current PO before planning.');
  return buildDraftPlan({saved:input.saved,active:input.active,start:el('start').value,shipTarget:el('target').value,
    weekdays:dayControls.flatMap((entry,index)=>entry.checked?[index]:[]),holidays:el('closure').value?[el('closure').value]:[],
    steps:milestones(reference.rows.reduce((sum,row)=>sum+row.quantity,0),rate),reported});
}
el('plan').addEventListener('submit',event=>{
  event.preventDefault();
  if(!currentScope())return;
  invalidatePpm();
  try{
    const plan=recalculate(events);
    el('notice').textContent='';
    showPlan(plan);
  }catch(error){el('notice').textContent=error.message;el('results').hidden=true;}
});
el('plan').addEventListener('input',()=>{invalidatePpm();el('report').hidden=true;el('results').hidden=true;el('actuals').hidden=true;el('recovery').hidden=true;el('notice').textContent='';});


function showDateVisual(plan,projection,departure){
  const frame=el('date-visual'), rows=el('date-series');
  const dates=[['Original plan',plan?.finish,'original'],[departure.state==='Reported, not verified'?'Reported departure':'Current forecast',departure.state==='Needs update'?null:projection?.finish,'forecast'],['Buyer target',projection?.target,'target']];
  frame.hidden=!plan?.finish||!projection?.target||(!projection?.finish&&departure.state!=='Needs update');
  rows.replaceChildren();
  if(frame.hidden)return;
  const day=date=>Date.parse(date+'T00:00:00Z')/86400000;
  const range=dates.flatMap(([,date])=>date?[day(date)]:[]);
  const start=Math.min(...range),finish=Math.max(...range);
  const format=date=>new Intl.DateTimeFormat('en-GB',{day:'numeric',month:'short',year:'numeric',timeZone:'UTC'}).format(new Date(date+'T00:00:00Z'));
  for(const [name,date,kind] of dates){
    const row=document.createElement('div'), label=document.createElement('strong'), when=document.createElement('time'), axis=document.createElement('span');
    row.className='date-row';row.dataset.kind=kind;label.textContent=name;
    if(!date){
      const text=document.createElement('span');text.textContent='Needs update';row.append(label,text);rows.append(row);continue;
    }
    when.dateTime=date;when.textContent=format(date);
    axis.className='date-axis';axis.setAttribute('aria-hidden','true');
    axis.style.setProperty('--date-pos',String(finish===start?50:(day(date)-start)/(finish-start)*100)+'%');
    row.append(label,when,axis);rows.append(row);
  }
  el('date-scale').textContent=finish===start?'Dates shown share the same day.':'Earlier dates are on the left.';
}
function renderMilestones(){
  const compareFrom=baseline??forecast;
  const latestKnown=events.reduce((last,event)=>event.known>last?event.known:last,'0001-01-01');
  const forecastById=new Map(forecast.tasks.map(task=>[task.id,task]));
  el('milestones').replaceChildren(...compareActuals(compareFrom,events,{asOf:latestKnown}).map(task=>{
    const li=document.createElement('li'), title=document.createElement('strong'), detail=document.createElement('span');
    const forecastStep=forecastById.get(task.id);
    const estimate=task.id==='ship'&&departureStatus(forecast,events).state==='Needs update'?'Needs update':forecastStep?.plannedEnd??'Unknown';
    title.textContent=task.label+(forecastStep?.critical?' · Critical path':'');
    detail.textContent='Plan: '+(task.plannedEnd??'Unknown')+' · Forecast: '+estimate+
      ' · Reported: '+(task.actual?.actual??'Not recorded')+(task.calendarDaysLate?' · '+task.calendarDaysLate+' days late':'');
    li.append(title,detail);return li;
  }));
}
el('completion').addEventListener('submit',event=>{
  event.preventDefault();
  if(!baseline||!currentScope())return;
  try{
    const entry={milestone:el('milestone').value,actual:el('actual-date').value,known:el('known-date').value,source:el('source-note').value};
    const next=addCompletion(baseline,events,entry);
    const updated=recalculate(next);
    events=next;
    showPlan(updated);
    el('actual-note').textContent='Reported date recorded. Dependent forecasts recalculated; the original plan is unchanged.';
  }catch(error){el('actual-note').textContent=error.message;}
});
let trial=null;
function clearProposal(){
 trial=null;el('save-proposal').hidden=true;el('capacity-outcome').textContent='';el('proposal-status').textContent='';
}
function showRecoveries(){
 if(!reference||!currentScope())return;
 try{
  const rows=readRecoveries(releaseLocal,reference,forecast,events,el('rate').valueAsNumber);
  el('recovery-history').hidden=!rows.length;
  el('saved-proposals').replaceChildren(...rows.map(row=>{
   const li=document.createElement('li');
   li.textContent=(row.historical?'Earlier forecast':'Matches current forecast')+' · Trial '+row.trialRate+' pcs/day · Current '+row.current+' → Proposed '+row.proposal+' · '+row.authority;
   return li;
  }));
 }catch{el('proposal-status').textContent='Saved recovery proposals are unavailable.';}
}
el('capacity-whatif').addEventListener('input',clearProposal);
el('plan').addEventListener('input',()=>{clearProposal();el('recovery').hidden=true;el('cutoffs').hidden=true;forecast=null;showRecoveries();});
el('save-proposal').addEventListener('click',()=>{
 if(!trial||!currentScope())return;
 try{
  saveRecovery(releaseLocal,{id:crypto.randomUUID(),at:new Date().toISOString(),current:forecast,projected:trial.projected,events,rate:el('rate').valueAsNumber,trialRate:trial.rate});
  el('proposal-status').textContent='Recovery proposal saved on this device. Plan unchanged.';
  trial=null;el('save-proposal').hidden=true;showRecoveries();
 }catch(error){el('proposal-status').textContent=error.message;}
});
el('capacity-whatif').addEventListener('submit',event=>{
  event.preventDefault();
  if(!forecast?.finish||el('recovery').hidden||!currentScope())return;
  clearProposal();
  try{
    const rate=el('proposed-rate').valueAsNumber;
    const projected=recalculate(events,rate);
    const result=compareCapacityForecast(forecast,projected,events);
    trial={projected,rate};el('save-proposal').hidden=false;
    const delta=result.daysGained>0?result.daysGained+(result.daysGained===1?' calendar day earlier':' calendar days earlier'):result.daysGained<0?-result.daysGained+(result.daysGained===-1?' calendar day later':' calendar days later'):'No change';
    el('capacity-outcome').textContent='Current '+result.current+' · With proposed output '+result.proposal+' · '+delta+'. Capacity not booked.';
  }catch(error){el('capacity-outcome').textContent=error.message;}
});
el('compare').addEventListener('click',()=>{
  if(!forecast?.finish||!currentScope()||departureStatus(forecast,events).state!=='Estimate only')return;
  const options=compareRecovery({quantity:10000,alternatives:[
    {id:'Split',legs:[{quantity:9200,date:'2027-02-01',costCents:65000},{quantity:800,date:'2027-02-07',costCents:45000}]},
    {id:'Wait',legs:[{quantity:10000,date:'2027-02-05',costCents:40000}]}
  ]});
  el('options').replaceChildren(...options.map(option=>{
    const li=document.createElement('li');
    li.textContent=option.id+' · USD '+(option.incrementalCents/100).toLocaleString('en-US')+
      ' extra · '+option.firstQuantity+' pieces on '+option.firstDate+' · All by '+option.finalDate+' · '+option.readiness;
    return li;
  }));
});

let freightCutoff=null;
function updateFreightContext(){
 const output=el('freight-context');
 const status=forecast?.finish?departureStatus(forecast,events).state:null;
 const parts=[];
 if(status==='Needs update')parts.push('The earlier forecast date passed without reported departure. Compare replacements only.');
 if(freightCutoff){
  const flagged=freightCutoff.review.rows.filter(r=>/late|passed|Rejected|Conflicting/.test(r.state));
  if(flagged.length)parts.push('Existing booking '+freightCutoff.booking+': '+flagged.map(r=>r.label+' ('+r.state+')').join('; ')+'. Verify new cutoffs separately.');
 }
 output.textContent=parts.join(' ');
}
const cutoffPanel=connectCutoffPanel({getReference:()=>reference,checkScope:currentScope,onChange:result=>{
 freightCutoff=result;updateFreightContext();freightCompare.reset(forecast);
}});
const freightCompare=connectFreightCompare({form:el('freight-compare'),output:el('freight-options'),basisLabel:el('freight-basis'),
 history:el('freight-history'),notice:el('freight-save-status'),report:el('report-freight'),onInvalidate:()=>{el('report').hidden=true;},
 getEarliest:()=>[forecast?.finish?departureStatus(forecast,events).asOf:null,freightCutoff?.asOf?.slice(0,10)].filter(Boolean).sort().at(-1)??null,
 getPlan:()=>saved?.kind==='manual-po'&&forecast?.finish&&!el('recovery').hidden&&currentScope()?forecast:null
});


function showPlan(plan){
    invalidatePpm();
    forecast=plan;
    el('cutoffs').hidden=!plan.finish;
    el('results').hidden=false;
    const departure=departureStatus(plan,events);
    el('status').textContent=departure.state==='Needs update'?'Departure needs an update. No departure reported as of '+departure.asOf+'.':departure.state==='Reported, not verified'?'Departure reported '+departure.date+' · Not verified':plan.finish?(plan.basedOnReported?'Forecast finish: ':'Planned finish: ')+plan.finish+(plan.calendarDaysLate?' · '+plan.calendarDaysLate+' calendar days after target':' · Within target'):'Finish not available. Add a sewing output rate.';
    el('report').hidden=true;
    el('save-plan').hidden=!plan.finish;
    el('preview-plan').hidden=!plan.finish;
    if(plan.finish&&!baseline)baseline=structuredClone(plan);
    showDateVisual(baseline,plan,departure);
    if(baseline){
      el('milestone').replaceChildren(...baseline.tasks.map(task=>{
        const option=document.createElement('option');option.value=task.id;option.textContent=task.label;return option;
      }));
    }
    renderMilestones();
    el('actuals').hidden=!baseline;
    const manual=saved?.kind==='manual-po', estimate=departure.state==='Estimate only';
    const compareNew=manual&&(estimate||departure.state==='Needs update');
    el('recovery').hidden=!estimate&&!compareNew;
    el('capacity-recovery').hidden=!estimate;
    el('order-freight').hidden=!compareNew;
    el('example-freight').hidden=manual||!estimate;
    freightCompare.reset(plan);updateFreightContext();

    el('options').replaceChildren();
    clearProposal();showRecoveries();
    el('ppm').hidden=!plan.finish;
    el('ppm').onclick=()=>{
      if(!plan.finish||!currentScope())return;
      try{
        const {orderId,revision,site,sourceCheckId,practice}=plan.basis;
        releaseSession.setItem(ppmKey,JSON.stringify({orderId,revision,site,sourceCheckId,practice,quantity:plan.basis.rows.reduce((sum,row)=>sum+row.quantity,0)}));
        window.location.assign('../ppm/');
      }catch{el('notice').textContent='Could not open the PPM practice record.';}
    };
    el('result-title').focus();
}

function showCopies(){
  if(!reference)return;
  try{
    const list=planCopies(releaseLocal,reference);
    el('plan-history').hidden=list.length===0;
    el('saved-plans').replaceChildren(...list.map((copy,i)=>{
      const li=document.createElement('li'),button=document.createElement('button');
      button.textContent='Open plan copy '+(i+1);button.type='button';
      button.addEventListener('click',()=>{
        try{
          const record=validateCopy(copy,reference);
          baseline=record.baseline;events=record.events;
          for(const key of ['start','target','rate'])el(key).value=record.readings[key];
          restoreCalendar(record.forecast.calendar);invalidatePpm();showPlan(record.forecast);el('notice').textContent='Saved plan and reported dates reopened.';
        }catch{el('notice').textContent='This copy could not be opened.';}
      });
      li.append(button);return li;
    }));
  }catch{el('notice').textContent='Saved plans are unavailable.';}
}
el('save-plan').addEventListener('click',()=>{
  if(el('results').hidden||!forecast?.finish||!currentScope())return;
  try{
    const readings=Object.fromEntries(['start','target','rate'].map(key=>[key,el(key).value]));
    putPlanCopy(releaseLocal,makePlanCopy({id:crypto.randomUUID(),at:new Date().toISOString(),baseline,forecast,events,readings}));
    showCopies();el('notice').textContent='Plan copy saved in this browser.';
  }catch(error){el('notice').textContent=error.message;}
});
el('preview-plan').addEventListener('click',()=>{
  if(el('results').hidden||!forecast?.finish||!currentScope())return;
  el('report-basis').textContent=el('basis').textContent;
  const originalCalendar=calendarLabel(baseline), currentCalendar=calendarLabel(forecast);
  el('report-calendar').textContent=originalCalendar===currentCalendar?'Plan and forecast calendar: '+originalCalendar:
   'Plan calendar: '+originalCalendar+' · Forecast calendar: '+currentCalendar;
  const departure=departureStatus(forecast,events);
  el('report-status').hidden=!departure.asOf;
  el('report-status').textContent=departure.asOf?'Status date: '+departure.asOf+' · Departure: '+departure.state+(departure.date?' · '+departure.date:''):'';
  el('plan-report-rows').replaceChildren(...reportRows(baseline,forecast,events).map(row=>{
    const tr=document.createElement('tr');tr.setAttribute('role','row');
    const cells=[row.milestone,row.plannedEnd,row.milestone==='Planned departure'&&departure.state==='Needs update'?'Needs update':row.forecastEnd,row.reportedEnd];
    for(const [index,value] of cells.entries()){
      const td=document.createElement('td');td.setAttribute('role','cell');
      if(index){
        const label=document.createElement('span');label.className='narrow-date-label';label.setAttribute('aria-hidden','true');label.textContent=['','Plan','Forecast','Reported'][index];td.append(label);
      }
      td.append(value??'—');tr.append(td);
    }
    return tr;
  }));
  cutoffPanel.fillReport();freightCompare.fillReport();
  el('report').hidden=false;el('report-heading').focus();
});
el('print').addEventListener('click',()=>{if(!el('report').hidden&&currentScope())window.print();});
showCopies();
showRecoveries();
