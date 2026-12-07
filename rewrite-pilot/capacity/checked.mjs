const safe=(n,min,max)=>Number.isSafeInteger(n)&&n>=min&&n<=max;
const text=(v,name)=>{if(typeof v!=='string'||!v.trim()||v.trim().length>80)throw Error('Enter '+name+'.');return v.trim();};
function dateValue(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))throw Error('Choose a start date for the seven-day window.');
 const d=new Date(value+'T00:00:00Z');
 if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==value)throw Error('Choose a valid start date.');
 return +d;
}
export function capacityDates(start){
 const day=dateValue(start);
 return Array.from({length:7},(_,i)=>new Date(day+i*86400000).toISOString().slice(0,10));
}
export function checkWeeklyCapacity(po,input){
 if(po?.practice!==true||!po.orderId||!po.revision||!po.site||!po.sourceCheckId||!Array.isArray(po.rows))throw Error('Open Capacity from a current checked PO.');
 const orderPieces=po.rows.reduce((a,r)=>a+r.quantity,0);
 const {requested,days,commitmentsKnown}=input;
 if(!safe(requested,1,orderPieces))throw Error('Requested pieces must be within this checked PO quantity.');
 const line=text(input.line,'a production line'),dates=capacityDates(input.start);
 if(!Array.isArray(days)||days.length!==7)throw Error('Check the seven-day working calendar.');
 if(!['Declared','Reviewed in practice','Observed in practice'].includes(input.basis))throw Error('Choose how the rate was obtained.');
 const rate=input.rate;
 if(rate!==null&&!safe(rate,1,100000000))throw Error('Enter a positive rate or leave it blank if unknown.');
 if(rate!==null)text(input.rateReference,'a rate reference');
 let total=rate===null?null:0,committed=commitmentsKnown===true?0:null,available=rate!==null&&commitmentsKnown===true?0:null;
 const records=days.map(({minutes,downtime,allocated},i)=>{
  if(!safe(minutes,0,1440)||!safe(downtime,0,minutes)||!safe(allocated,0,100000000))throw Error('Check planned minutes, downtime and listed pieces for '+dates[i]+'.');
  const working=minutes-downtime;
  const daily=rate===null?null:Math.floor(rate*working/480);
  if(total!==null)total+=daily;
  if(committed!==null)committed+=allocated;
  const dailyRemaining=available===null?null:Math.max(0,daily-allocated);
  if(available!==null)available+=dailyRemaining;
  return {date:dates[i],minutes,downtime,working,capacity:daily,allocated:commitmentsKnown===true?allocated:null,available:dailyRemaining,
   overcommitted:dailyRemaining!==null&&allocated>daily};
 });
 const shortfall=available===null?null:Math.max(0,requested-available);
 const state=rate===null?'Rate needed':committed===null?'Commitments need review':records.some(r=>r.overcommitted)?'Existing allocation exceeds a day’s capacity':shortfall?'Short by '+shortfall.toLocaleString('en-US')+' pieces':'Fits listed practice capacity';
 return {line,start:input.start,basis:input.basis,rate,orderPieces,requested,total,committed,available,shortfall,state,days:records,
  proposalAllowed:state==='Fits listed practice capacity',booked:false,reserved:false,externallyConfirmed:false};
}
