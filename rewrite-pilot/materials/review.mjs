const qty=value=>Number.isSafeInteger(value)&&value>=0&&value<=1e9;
const identifiers=['orderId','revision','site','material','unit'];
const matches=(a,b)=>identifiers.every(k=>typeof a?.[k]==='string'&&a[k]&&a[k]===b?.[k]);
export function reviewMaterials({requirement,lot,otherAllocations=[]}){
 if(!matches(requirement,requirement)||!requirement.bom||requirement.practice!==true||!qty(requirement.required)||!requirement.required)throw new TypeError('Enter the current practice material requirement.');
 if(!lot?.id||!['Pending','Passed in practice','Failed in practice'].includes(lot.qa))throw new TypeError('Enter lot identity and a quality status.');
 for(const key of ['booked','received','assigned','issued'])if(!qty(lot[key]))throw new TypeError('Enter valid quantities in the same unit.');
 if(lot.issued>Math.min(lot.assigned,lot.received)||lot.assigned>lot.received)throw new RangeError('Assigned or issued quantity exceeds received stock.');
 if(!Array.isArray(otherAllocations)||otherAllocations.some(x=>!qty(x.quantity)||!x.id)||new Set(otherAllocations.map(x=>x.id)).size!==otherAllocations.length)throw new TypeError('Review the allocation records.');
 const assignedElsewhere=otherAllocations.filter(x=>x.lotId===lot.id&&x.site===lot.site&&x.material===lot.material&&x.unit===lot.unit).reduce((sum,x)=>sum+x.quantity,0);
 const shortage=lot.unit===requirement.unit?Math.max(0,requirement.required-lot.assigned):null;
 const reasons=[];
 const scoped=matches(requirement,lot)&&lot.bom===requirement.bom;
 if(!scoped)reasons.push('Material lot or BOM version does not match');
 if(requirement.usageReviewed!==true)reasons.push('Usage basis not reviewed');
 if(lot.qa!=='Passed in practice')reasons.push('Lot quality not cleared');
 if(shortage)reasons.push('Not enough assigned');
 if(lot.assigned+assignedElsewhere>lot.received)reasons.push('Stock allocated to more than one order');
 if(lot.issued&&(!scoped||lot.qa!=='Passed in practice'))reasons.push('Reported issue is not supported by current material evidence');
 return {state:reasons.length?'Needs review':'Ready in practice',required:requirement.required,booked:lot.booked,received:lot.received,
  assigned:lot.assigned,reportedIssued:lot.issued,shortage,assignedElsewhere,reasons,productionRelease:'Not authorised'};
}
