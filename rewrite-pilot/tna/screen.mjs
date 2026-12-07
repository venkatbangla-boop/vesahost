import {practiceOrder,transferKey} from '../order/practice.mjs';
import {makePlanningReference} from '../order/snapshot.mjs';
import {buildDraftPlan,sewingDays} from './plan.mjs';
const el=id=>document.getElementById(id);
const active=practiceOrder();
const ppmKey='vesa.rewrite.practice.ppm-reference.v1';
const invalidatePpm=()=>{try{sessionStorage.removeItem(ppmKey);}catch{}};
let saved=null, reference=null;
invalidatePpm();
try{
  const candidate=JSON.parse(sessionStorage.getItem(transferKey)??'null');
  if(candidate){
    const outcome=makePlanningReference(candidate,active);
    reference=outcome.reference;
    if(!reference)el('notice').textContent=outcome.state+'. Return to the purchase order to check the current revision.';
    else{
      saved=candidate;
      el('basis').textContent=reference.orderId+' · '+reference.revision+' · '+reference.site+' · '+reference.rows.reduce((sum,row)=>sum+row.quantity,0)+' pieces';
      el('work').hidden=false;
    }
  }
}catch{el('notice').textContent='Could not open the PO reference. Return to the purchase order.';}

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
el('plan').addEventListener('submit',event=>{
  event.preventDefault();
  if(!reference)return;
  invalidatePpm();
  try{
    const rate=el('rate').value===''?null:el('rate').valueAsNumber;
    const plan=buildDraftPlan({saved,active,start:el('start').value,shipTarget:el('target').value,
      weekdays:[1,2,3,4,5],steps:milestones(reference.rows.reduce((sum,row)=>sum+row.quantity,0),rate)});
    el('notice').textContent='';
    el('results').hidden=false;
    el('status').textContent=plan.finish?'Planned finish: '+plan.finish+(plan.calendarDaysLate?' · '+plan.calendarDaysLate+' calendar days after target':' · Within target'):'Finish not available. Add a sewing output rate.';
    el('milestones').replaceChildren(...plan.tasks.map(task=>{
      const li=document.createElement('li');
      li.textContent=task.label+' · '+(task.plannedStart?(task.plannedStart===task.plannedEnd?task.plannedEnd:task.plannedStart+' to '+task.plannedEnd):'Waiting for duration')+(task.critical?' · Critical path':'');
      return li;
    }));
    el('ppm').hidden=!plan.finish;
    el('ppm').onclick=()=>{
      if(!plan.finish)return;
      try{
        const {orderId,revision,site,sourceCheckId,practice}=plan.basis;
        sessionStorage.setItem(ppmKey,JSON.stringify({orderId,revision,site,sourceCheckId,practice,quantity:plan.basis.rows.reduce((sum,row)=>sum+row.quantity,0)}));
        window.location.assign('../ppm/');
      }catch{el('notice').textContent='Could not open the PPM practice record.';}
    };
    el('result-title').focus();
  }catch(error){el('notice').textContent=error.message;el('results').hidden=true;}
});
el('plan').addEventListener('input',()=>{invalidatePpm();el('results').hidden=true;el('notice').textContent='';});
