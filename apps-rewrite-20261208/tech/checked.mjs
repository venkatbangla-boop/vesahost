const variants=['style','colour','size'];
const pointKey=s=>s.trim().replace(/\s+/g,' ').toLowerCase();
const match=(a,b)=>variants.every(k=>typeof a?.[k]==='string'&&a[k]===b?.[k]);
const units=new Set(['cm','mm','in']);
const materialUnits=new Set(['kg','m','pcs']);
export const maxSpecRows=1500;
const short=(v,label,max=80)=>{
 if(typeof v!=='string'||!v.trim()||v.trim().length>max)throw Error('Enter '+label+'.');
 return v.trim();
};
function decimal(value,whole=false){
 if(value==null||value==='')return null;
 const s=String(value);
 if(!/^(0|[1-9]\d{0,5})(\.\d{1,3})?$/.test(s)||(whole&&s.includes('.')))throw Error('Enter a nonnegative number with at most three decimals; pieces must be whole.');
 const [integer,fraction='']=s.split('.');
 return Number(integer)*1000+Number(fraction.padEnd(3,'0'));
}
const show=value=>value===null?null:value/1000;
function day(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))throw Error('Enter a revision date.');
 const date=new Date(value+'T00:00Z');
 if(!Number.isFinite(+date)||date.toISOString().slice(0,10)!==value)throw Error('Enter a valid revision date.');
 return value;
}
export function reviewTechPack(po,input){
 if(po?.practice!==true||!po.sourceCheckId||!po.rows?.some(row=>match(row,input.variant)))throw Error('Choose an exact style, colour and size from the current checked PO.');
 const variant=Object.fromEntries(variants.map(k=>[k,input.variant[k]])),spec=short(input.spec,'a specification revision'),date=day(input.date);
 const status=input.state;
 if(!['Draft','Reviewed in practice'].includes(status))throw Error('Choose a draft or practice review status.');
 if(!Array.isArray(input.measurements)||!input.measurements.length||input.measurements.length>maxSpecRows)throw Error('Enter 1 to 1,500 measurement rows. More rows cannot be saved or printed.');
 if(!Array.isArray(input.materials)||input.materials.length>40||!Array.isArray(input.workmanship)||input.workmanship.length>40)throw Error('Use up to 40 material lines and 40 workmanship notes.');
 const seen=new Set(),missing=[];
 const measurements=input.measurements.map((m,i)=>{
  const point=short(m.point,'a measurement point'),key=pointKey(point);
  if(seen.has(key))throw Error('Measurement point '+point+' appears twice.');
  seen.add(key);
  if(!units.has(m.unit))throw Error('Choose cm, mm or inches for '+point+'.');
  const target=decimal(m.target),lower=decimal(m.lower),upper=decimal(m.upper);
  if(target!==null&&lower!==null&&lower>target)throw Error('Lower tolerance cannot exceed the target at '+point+'.');
  if(target===null||lower===null||upper===null)missing.push('Measurement row '+(i+1));
  return {point,unit:m.unit,target:show(target),lower:show(lower),upper:show(upper)};
 });
 const materialIds=new Set();
 const materials=input.materials.map((m,i)=>{
  const name=short(m.name,'a material name'),key=pointKey(name);
  if(materialIds.has(key))throw Error('Material '+name+' appears twice.');
  materialIds.add(key);
  if(!materialUnits.has(m.unit))throw Error('Choose the measured unit for '+name+'.');
  const quantity=decimal(m.quantity,m.unit==='pcs');
  if(quantity===null||quantity===0)missing.push('Material row '+(i+1));
  return {name,unit:m.unit,quantity:show(quantity)};
 });
 const workmanship=input.workmanship.map(note=>short(note,'a workmanship instruction',160));
 if(status==='Reviewed in practice'&&!short(input.reference,'a practice review reference',100))throw Error('Enter a practice review reference.');
 const state=missing.length?'Incomplete draft':status==='Reviewed in practice'?'Reviewed in practice':'Draft';
 return {spec,date,variant,state,missing,measurements,materials,workmanship,
  checkedPoPieces:po.rows.find(r=>match(r,variant)).quantity,
  externallyApproved:false,productionReleased:false};
}
