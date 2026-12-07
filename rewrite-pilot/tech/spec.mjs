const text=(v,max=60)=>typeof v==='string'&&v.trim()&&v.trim().length<=max?v.trim():null;
const validSize=new Set(['XS','S','M','L','XL','XXL','3XL']);
export function draftSpec({scope,rows,reference=null}){
 if(scope?.practice!==true||!text(scope.style)||!text(scope.orderId)||!text(scope.poRevision)||!text(scope.specRevision))throw new TypeError('Enter the practice style and exact revision.');
 if(!Array.isArray(rows)||!rows.length||rows.length>2000)throw new TypeError('Use between 1 and 2,000 measurement rows for this practice output.');
 const byKey=new Set();
 const measurements=rows.map(row=>{
  const point=text(row.point),size=text(row.size),unit=row.unit;
  if(!point||!validSize.has(size)||!['cm','in'].includes(unit)||!Number.isFinite(row.value)||row.value<=0||row.value>1000||
    !Number.isFinite(row.tolerance)||row.tolerance<0||row.tolerance>row.value)throw new TypeError('Each measurement needs size, value, unit and a valid tolerance.');
  const key=JSON.stringify([point.toLowerCase(),size]);
  if(byKey.has(key))throw new TypeError('A measurement point and size can only appear once.');
  byKey.add(key);
  return {point,size,value:row.value,unit,tolerance:row.tolerance};
 });
 const accepted=['orderId','poRevision','specRevision','style'].every(key=>scope[key]===reference?.[key]);
 return {scope:{practice:true,style:scope.style,orderId:scope.orderId,poRevision:scope.poRevision,specRevision:scope.specRevision},
  status:'Practice draft',measurements,reference:!reference?'Not recorded':accepted?'Matching reference only':'Earlier or different reference',
  release:'Not authorised'};
}
export function draftReport(spec){
 return {heading:'Practice tech pack',scope:spec.scope,status:spec.status,reference:spec.reference,release:spec.release,
  rows:spec.measurements.map(({point,size,value,unit,tolerance})=>[point,size,value,unit,tolerance])};
}
