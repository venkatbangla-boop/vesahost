import {checkSampling,practiceInspection} from './review.mjs';

const phys=id=>typeof id==='string'?id.trim().toLowerCase():'';
const whole=(n,max)=>Number.isSafeInteger(n)&&n>=0&&n<=max;
const variant=r=>JSON.stringify([r.style,r.colour,r.size]);
export function cartonsFor(packing){
 if(!packing?.id||!Array.isArray(packing.cartons)||!Array.isArray(packing.packed))throw Error('Open Inspection from a current Packing check.');
 const boxes=new Map();
 for(const c of packing.cartons){
  const key=phys(c.id);if(!key||boxes.has(key))throw Error('Use unique physical carton IDs.');
  boxes.set(key,{id:c.id,label:c.label,lines:new Map()});
 }
 for(const r of packing.packed){
  const box=boxes.get(phys(r.cartonId));
  if(!box||!whole(r.quantity,1e7)||r.quantity<1)throw Error('Check the contents of each physical carton.');
  const key=variant(r),old=box.lines.get(key);
  box.lines.set(key,{style:r.style,colour:r.colour,size:r.size,quantity:(old?.quantity??0)+r.quantity});
 }
 return [...boxes.values()].map(({id,label,lines})=>({id,label,lines:[...lines.values()]}));
}
export function inspectCheckedCarton(packing,input,openedIds=[]){
 const box=cartonsFor(packing).find(c=>phys(c.id)===phys(input.carton));
 if(!box)throw Error('Select a physical carton from this packing list.');
 if(openedIds.map(phys).includes(phys(box.id)))throw Error('This carton was already recorded for this packing list.');
 if(!Array.isArray(input.checked)||input.checked.length!==box.lines.length||input.checked.some((n,i)=>!whole(n,box.lines[i].quantity)))throw Error('Pieces checked cannot exceed the packed quantity for a style, colour and size.');
 const units=input.checked.reduce((a,b)=>a+b,0);
 if(!whole(input.defective,units))throw Error('Pieces with defects cannot exceed the number checked.');
 const observation=practiceInspection({cartons:[box],units,defects:input.defects,points:input.points,outside:input.outside,packing:input.packing});
 const occurrences=Object.values(observation.defectOccurrences).reduce((a,b)=>a+b,0);
 if(occurrences<input.defective||(input.defective===0&&occurrences>0))throw Error('Check that defective pieces and defect counts agree.');
 const plan=checkSampling({lot:packing.packedPieces,level:'I',major:2.5,minor:4});
 return {
  carton:box.id,label:box.label,variants:box.lines.map((r,i)=>({...r,checked:input.checked[i]})),
  defective:input.defective,...observation,sampling:plan.message,
  buyerDisposition:'Not recorded',buyerReleased:false,shipmentReleased:false
 };
}
