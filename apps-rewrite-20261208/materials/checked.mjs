const units=new Set(['kg','m','pcs']);
const word=(v,label)=>{if(typeof v!=='string'||!v.trim()||v.trim().length>80)throw Error('Enter '+label+'.');return v.trim();};
function measure(value,unit){
 const s=String(value);
 if(!/^(0|[1-9]\d{0,6})(\.\d{1,3})?$/.test(s)||!units.has(unit)||(unit==='pcs'&&s.includes('.')))throw Error('Enter valid quantities in the same unit; pieces must be whole.');
 const [a,b='']=s.split('.');
 return Number(a)*1000+Number(b.padEnd(3,'0'));
}
export const materialAmount=value=>value/1000;
function checkDate(value,label){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value))throw Error('Enter '+label+'.');
 const date=new Date(value+'T00:00Z');
 if(!Number.isFinite(+date)||date.toISOString().slice(0,10)!==value)throw Error('Enter a valid '+label+'.');
 return value;
}
const variantMatches=(a,b)=>['style','colour','size'].every(k=>typeof a?.[k]==='string'&&a[k]===b?.[k]);
const amounts=['booked','received','released','allocated','issued'];
const key=value=>value.trim().toLowerCase();
export function checkMaterialLots(po,input){
 if(po?.practice!==true||!po.sourceCheckId||!Array.isArray(po.rows)||!po.rows.some(row=>variantMatches(row,input.variant)))throw Error('Select a material for an exact variant on the current checked PO.');
 const name=word(input.name,'a material name'),bom=word(input.bom,'the current BOM revision'),unit=input.unit;
 if(!units.has(unit))throw Error('Choose the original measured unit.');
 const asOf=checkDate(input.asOf,'review date'),required=measure(input.required,unit);
 if(required===0)throw Error('Enter a requirement greater than zero.');
 if(!['Estimated','Reviewed consumption','Usage conflict'].includes(input.basis))throw Error('Choose the usage basis.');
 if(input.basis==='Reviewed consumption')word(input.basisReference,'the reviewed consumption reference');
 if(!Array.isArray(input.lots)||input.lots.length<1||input.lots.length>20)throw Error('Enter one to twenty physical material lots.');
 const ids=new Set();
 const lots=input.lots.map(raw=>{
  const id=word(raw.id,'a physical lot ID'),lotBom=word(raw.bom,'the lot BOM revision');
  if(ids.has(key(id)))throw Error('A material lot can only be counted once.');
  ids.add(key(id));
  if(raw.unit!==unit)throw Error('Lot '+id+' uses a different unit. Check it separately.');
  const quantities=Object.fromEntries(amounts.map(k=>[k,measure(raw[k],unit)]));
  const {booked,received,released,allocated,issued}=quantities;
  if(released>received)throw Error('QA-released quantity cannot exceed receipts for lot '+id+'.');
  if(issued>released||issued>allocated)throw Error('Issued quantity exceeds QA release or allocation for lot '+id+'.');
  if(!['Pending','Released in practice','Rejected'].includes(raw.qa))throw Error('Choose the lot QA status.');
  if(raw.qa!=='Released in practice'&&released>0)throw Error('Record a matching QA decision before entering released quantity.');
  const expiry=raw.expiry?checkDate(raw.expiry,'QA expiry date'):null;
  const notes=[];
  if(lotBom!==bom)notes.push('Earlier BOM revision');
  if(allocated>Math.max(booked,received))notes.push('Allocation exceeds documented quantity');
  if(received>booked)notes.push('Receipt exceeds booked quantity');
  if(raw.qa==='Rejected')notes.push('QA rejection');
  if(raw.qa==='Pending'&&allocated>0)notes.push('QA review pending');
  if(raw.qa==='Released in practice'&&(!raw.qaReference?.trim()||!expiry))notes.push('QA reference or expiry missing');
  if(expiry&&expiry<asOf)notes.push('QA evidence expired');
  if(raw.otherOrder===true)notes.push('Allocation claimed by another PO');
  if(raw.localConflict===true)notes.push('Same lot claimed in another saved practice check');
  const eligible=notes.length===0&&raw.qa==='Released in practice'?Math.min(released,allocated):0;
  return {id,bom:lotBom,qa:raw.qa,notes,eligible,...quantities};
 });
 const sums=Object.fromEntries([...amounts,'eligible'].map(k=>[k,lots.reduce((a,r)=>a+r[k],0)]));
 const unallocated=Math.max(0,required-sums.allocated),uncovered=Math.max(0,required-sums.eligible);
 const review=input.basis!=='Reviewed consumption'||lots.some(l=>l.notes.length);
 const state=review?'Review needed':uncovered?'Current QA-backed allocation short':'Practice coverage recorded';
 return {name,bom,unit,asOf,required,basis:input.basis,lots,...sums,unallocated,uncovered,
  remainingToIssue:Math.max(0,required-sums.issued),state,materialsReleased:false,productionReleased:false};
}
