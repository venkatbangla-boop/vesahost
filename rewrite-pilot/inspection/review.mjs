function whole(number, upper=1e7) {
 if(!Number.isSafeInteger(number)||number<0||number>upper)throw new TypeError('Enter whole quantities within the inspected scope.');
 return number;
}
export function checkSampling({lot,level,major,minor}){
 if(whole(lot)<1||!['I','II','III'].includes(level)||![major,minor].every(value=>Number.isFinite(value)&&value>0))throw new TypeError('Enter the lot size, inspection level and both AQL values.');
 // The practice build has no verified, permitted sampling reference.
 return {state:'Needs review',message:'Sampling plan not verified'};
}
export function practiceInspection({cartons,units,defects,points,outside,packing}){
 if(!Array.isArray(cartons)||!cartons.length||cartons.length>1000)throw new TypeError('Select at least one practice carton.');
 const ids=new Set();
 for(const box of cartons){
  const id=typeof box.id==='string'?box.id.trim().toLowerCase():'';
  if(!id||ids.has(id)||box.openedBefore===true)throw new TypeError('Use distinct physical cartons that were not opened before.');
  ids.add(id);
 }
 const inspected=whole(units);
 if(inspected===0)throw new TypeError('Enter the number of pieces actually checked in the practice.');
 const findings=['critical','major','minor'].map(name=>[name,whole(defects[name])]);
 whole(points);whole(outside,points);
 if(!['Not checked','Difference recorded','Quantities match'].includes(packing))throw new TypeError('Select the observed packing result.');
 return {cartonCount:ids.size,units:inspected,defectOccurrences:Object.fromEntries(findings),
   workmanship:'Recorded only. No verified sampling plan.',
   measurements:points===0?'Not checked':outside*10>points?'Outside practice limit':'Within practice limit',
   points,outside,packing,disposition:'Not authorised. Buyer disposition is not recorded.'};
}
