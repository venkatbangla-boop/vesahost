const whole=n=>Number.isSafeInteger(n)&&n>=0&&n<=1000000;
export function parseRatio(value){
 if(typeof value!=='string'||!/^([1-9][0-9]{0,2}-){3}[1-9][0-9]{0,2}$/.test(value))throw Error('Enter a four-part positive size ratio.');
 return value.split('-').map(Number);
}
export function allocateRatios(rows,sizes){
 if(!Array.isArray(sizes)||sizes.length!==4||sizes.some(s=>typeof s!=='string'||!/^[a-z0-9][a-z0-9 -]{0,15}$/i.test(s.trim()))||
    new Set(sizes.map(s=>s.trim().toUpperCase())).size!==4)throw Error('Enter four different size names in the same order as the ratio.');
 return rows.flatMap(row=>{
  const {original,extra,proposed}=row;
  if(![original,extra,proposed].every(whole)||original<1||original+extra!==proposed)throw Error('Original plus requested extra must equal proposed quantity.');
  const parts=parseRatio(row.ratio), denominator=parts.reduce((n,v)=>n+v,0);
  if(parts.some(part=>(original*part)%denominator||(proposed*part)%denominator))throw Error('This ratio does not divide both quantities into whole pieces. Review the allocation.');
  return parts.map((part,i)=>({style:row.style,colour:row.colour,size:sizes[i].trim().toUpperCase(),original:original*part/denominator,proposed:proposed*part/denominator}));
 });
}
