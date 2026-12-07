const MAX=100000000;
function count(value,description){
 if(!Number.isSafeInteger(value)||value<0||value>MAX)throw new TypeError('Enter a whole quantity for '+description+'.');
 return value;
}
const scopeKeys=['factory','site','line','week','rateVersion'];
const exact=(a,b)=>scopeKeys.every(k=>typeof a?.[k]==='string'&&a[k].trim()&&a[k]===b?.[k]);

export function evaluateCapacity({scope,piecesPerDay,workingDays,shutdownDays,commitments,requested}){
 if(scope?.practice!==true||!exact(scope,scope))throw new TypeError('Select the practice factory, line and week.');
 const request=count(requested,'requested pieces');
 if(!request)throw new TypeError('Request at least one piece.');
 if(!Number.isInteger(workingDays)||workingDays<1||workingDays>7||!Number.isInteger(shutdownDays)||shutdownDays<0||shutdownDays>workingDays)throw new TypeError('Check working and shutdown days.');
 if(!Array.isArray(commitments))throw new TypeError('Enter the current commitments.');
 if(piecesPerDay==null)return {state:'Rate needed',capacity:null,committed:null,remaining:null,shortfall:null,booked:false};
 const rate=count(piecesPerDay,'daily output');
 if(!rate)throw new TypeError('Enter a positive daily rate.');
 const capacity=rate*(workingDays-shutdownDays);
 const sameLine=commitments.filter(entry=>scopeKeys.slice(0,-1).every(k=>scope[k]===entry.scope?.[k])&&entry.state==='Confirmed in practice');
 if(sameLine.some(entry=>!exact(scope,entry.scope)))return {state:'Review existing commitments',capacity,committed:null,remaining:null,shortfall:null,booked:false};
 const confirmed=sameLine;
 if(confirmed.some(entry=>!entry.id)||new Set(confirmed.map(x=>x.id)).size!==confirmed.length)throw new TypeError('Check for duplicate commitment evidence.');
 const committed=confirmed.reduce((sum,entry)=>sum+count(entry.quantity,'committed pieces'),0);
 if(!Number.isSafeInteger(committed))throw new RangeError('Committed quantity is too large.');
 const remaining=Math.max(0,capacity-committed);
 const shortfall=Math.max(0,request-remaining);
 return {state:shortfall?'Insufficient capacity':'Fits listed capacity',capacity,committed,remaining,shortfall,requested:request,
   booking:'Not booked',booked:false,scope:{...scope}};
}

export function makeProposal(result,scope,id){
 if(result?.state!=='Fits listed capacity'||result.booked!==false||scope?.practice!==true||!exact(scope,result.scope)||typeof id!=='string'||!id.trim())throw new TypeError('Only a matching available practice check can be saved as a proposal.');
 return {id,scope:Object.fromEntries([...scopeKeys,'practice'].map(k=>[k,scope[k]])),quantity:result.requested,state:'Practice proposal',booked:false};
}
