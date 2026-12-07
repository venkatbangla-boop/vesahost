import {compareOrder} from '../order/order.mjs';
const mm=(value,field)=>{
 if(!Number.isInteger(value)||value<1||value>25000)throw new TypeError(field+' must be positive whole millimetres.');
 return value;
};
const grams=value=>{
 if(!Number.isSafeInteger(value)||value<1||value>1e9)throw new TypeError('Enter a positive weight in grams.');
 return value;
};
const physicalKey=value=>{
 const key=typeof value==='string'?value.trim().toLowerCase():'';
 if(!key||key.length>100)throw new TypeError('Enter a physical carton ID.');
 return key;
};
export function checkPacking({order,packed,cartons,door,payloadGrams,volumeLimitM3}){
 const quantities=compareOrder(order,packed);
 if(!Array.isArray(cartons)||!cartons.length||cartons.length>10000)throw new TypeError('Enter the carton list.');
 const physical=new Map();
 const lineKeys=new Set();
 for(const carton of cartons){
  const key=physicalKey(carton.id);
  if(physical.has(key))throw new TypeError('Duplicate physical carton ID: '+carton.id);
  const data={label:String(carton.label??''),length:mm(carton.lengthMm,'Length'),width:mm(carton.widthMm,'Width'),height:mm(carton.heightMm,'Height'),gross:carton.grossGrams==null?null:grams(carton.grossGrams),lines:0};
  physical.set(key,data);
 }
 for(const row of packed){
  const line=physicalKey(row.lineId), carton=physical.get(physicalKey(row.cartonId));
  if(lineKeys.has(line))throw new TypeError('Duplicate packing line: '+row.lineId);
  if(!carton)throw new TypeError('Packing line does not identify a known carton.');
  carton.lines++;lineKeys.add(line);
 }
 if([...physical.values()].some(box=>!box.lines))throw new TypeError('A physical carton is missing its packing lines.');
 const doorH=mm(door.heightMm,'Door height'),doorW=mm(door.widthMm,'Door width');
 const payload=grams(payloadGrams);
 if(!Number.isFinite(volumeLimitM3)||volumeLimitM3<=0||volumeLimitM3>1000)throw new TypeError('Enter the available volume.');
 let mm3=0, gross=0, missing=0;
 const doorFailures=[];
 for(const [id,box] of physical){
  mm3+=box.length*box.width*box.height;
  if(box.gross==null)missing++;else gross+=box.gross;
  if(box.height>doorH||Math.min(box.width,box.length)>doorW)doorFailures.push({id,label:box.label});
 }
 return {quantities,physicalCount:physical.size,volumeM3:mm3/1e9,volumeFits:mm3/1e9<=volumeLimitM3,
   knownGrossGrams:gross,missingGross:missing,payloadState:gross>payload?'Over limit':missing?'Unknown':'Within limit',
   doorState:doorFailures.length?'Does not fit upright':'Upright door sizes pass',doorFailures,
   statement:'Measurements only. Physical loading and release are not confirmed.'};
}
