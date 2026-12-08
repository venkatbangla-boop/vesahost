import {makePlanningReference} from '../order/snapshot.mjs';

const dayMs=86400000;
function dayNumber(date){
  if(typeof date!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(date)) throw new TypeError('Enter a valid calendar date.');
  const value=Date.parse(date+'T00:00:00Z');
  if(!Number.isFinite(value)||new Date(value).toISOString().slice(0,10)!==date) throw new TypeError('Enter a valid calendar date.');
  return value/dayMs;
}
const dayText=day=>new Date(day*dayMs).toISOString().slice(0,10);
const maxDay=dayNumber('9999-12-31');

function workCalendar(weekdays, holidays) {
  if(!Array.isArray(weekdays)||!weekdays.length||weekdays.some(d=>!Number.isInteger(d)||d<0||d>6)) throw new TypeError('Select the factory working days.');
  if(!Array.isArray(holidays)||holidays.length>100)throw new TypeError('Check the factory closure dates.');
  const work=new Set(weekdays), closed=new Set(holidays.map(dayNumber));
  const works=day=>work.has(((day+4)%7+7)%7)&&!closed.has(day);
  const move=(day, direction)=>{
    while(!works(day)) {
      day+=direction;
      if(day>maxDay||day<-719162) throw new RangeError('Plan falls outside supported dates.');
    }
    return day;
  };
  return {next:day=>move(day,1),previous:day=>move(day,-1),between:(from,to)=>{
    let count=0;
    for(let d=from;d<to;d++) if(works(d))count++;
    return count;
  }};
}

function sortTasks(tasks) {
  if(!Array.isArray(tasks)||!tasks.length||tasks.length>100) throw new TypeError('Enter between 1 and 100 milestones.');
  const byId=new Map();
  for(const task of tasks){
    if(!task?.id||!task.label||byId.has(task.id)||!Array.isArray(task.after)) throw new TypeError('Milestones must have unique names and known prerequisites.');
    if(task.days!==null&&(!Number.isInteger(task.days)||task.days<1||task.days>730)) throw new TypeError('Enter a duration in working days, or mark it unknown.');
    byId.set(task.id,task);
  }
  const visits=new Set(),done=new Set(),ordered=[];
  function visit(id){
    if(done.has(id))return;
    if(visits.has(id)||!byId.has(id))throw new TypeError('Check milestone dependencies.');
    visits.add(id);
    const task=byId.get(id);
    for(const dependency of task.after)visit(dependency);
    visits.delete(id); done.add(id);ordered.push(task);
  }
  for(const id of byId.keys())visit(id);
  return ordered;
}

export function buildDraftPlan({saved,active,start,shipTarget,weekdays,holidays=[],steps,reported={}}){
  const input=makePlanningReference(saved,active);
  if(!input.reference)return {state:input.state,tasks:[],finish:null};
  const first=dayNumber(start), target=dayNumber(shipTarget);
  const calendar=workCalendar(weekdays,holidays);
  const ordered=sortTasks(steps), calc=new Map();
  const anchors=new Map(Object.entries(reported).map(([id,date])=>[id,dayNumber(date)]));
  if([...anchors.keys()].some(id=>!ordered.some(step=>step.id===id)))throw new TypeError('Select a known milestone.');
  const allPrior=new Map();
  for(const step of ordered){
    const prerequisites=step.after.map(id=>calc.get(id));
    const knownPrior=new Set(step.after.flatMap(id=>[...allPrior.get(id)]));
    const anchor=anchors.get(step.id);
    if(anchor!==undefined&&[...knownPrior].some(date=>date>=anchor))throw new TypeError('Reported dates conflict with the milestone order. Review the earlier dates.');
    if(anchor!==undefined)knownPrior.add(anchor);
    allPrior.set(step.id,knownPrior);
    let begin=null, end=null;
    if(anchor!==undefined){
      if(anchor<first)throw new TypeError('A reported date is earlier than the plan start.');
      end=anchor;
    }else if(step.days!==null&&prerequisites.every(p=>p.end!==null)){
      begin=calendar.next(Math.max(first,...prerequisites.map(p=>p.end+1)));
      end=begin;
      for(let i=1;i<step.days;i++)end=calendar.next(end+1);
    }
    calc.set(step.id,{step,begin,end});
  }
  const incomplete=[...calc.values()].some(task=>task.end===null);
  const finish=incomplete?null:Math.max(...[...calc.values()].map(task=>task.end));
  if(finish!==null&&anchors.size===0){
    const successors=new Map(ordered.map(step=>[step.id,[]]));
    for(const step of ordered)for(const p of step.after)successors.get(p).push(step.id);
    for(const step of [...ordered].reverse()){
      const row=calc.get(step.id);
      row.latestEnd=calendar.previous(Math.min(finish,...successors.get(step.id).map(id=>calc.get(id).latestStart-1)));
      row.latestStart=row.latestEnd;
      for(let i=1;i<step.days;i++)row.latestStart=calendar.previous(row.latestStart-1);
      row.float=calendar.between(row.begin,row.latestStart);
    }
  }
  return {state:incomplete?'Needs duration':'Draft plan',basis:input.reference,
    finish:finish===null?null:dayText(finish), target:dayText(target),
    calendar:{weekdays:[...new Set(weekdays)].sort((a,b)=>a-b),closures:[...new Set(holidays)].sort()},
    calendarDaysLate:finish===null?null:Math.max(0,finish-target),basedOnReported:anchors.size,
    tasks:[...calc.values()].map(x=>({id:x.step.id,label:x.step.label,plannedStart:x.begin===null?null:dayText(x.begin),plannedEnd:x.end===null?null:dayText(x.end),critical:x.float===undefined?null:x.float===0,floatWorkdays:x.float??null,actual:null})),
    authority:'Practice plan only; shipment and production are not confirmed'};
}

export function sewingDays(pieces,piecesPerDay){
  if(!Number.isSafeInteger(pieces)||pieces<1) throw new TypeError('Enter the order quantity.');
  if(piecesPerDay===null)return null;
  if(!Number.isSafeInteger(piecesPerDay)||piecesPerDay<1)throw new TypeError('Enter a positive daily output.');
  return Math.ceil(pieces/piecesPerDay);
}
