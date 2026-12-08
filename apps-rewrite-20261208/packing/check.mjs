import {compareOrder} from '../order/order.mjs';
const mm=(value,field)=>{
 if(!Number.isInteger(value)||value<1||value>25000)throw new TypeError(field+' must be positive whole millimetres.');
 return value;
};
const optionalMm=(value,label)=>value==null?null:mm(value,label);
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
  const data={label:String(carton.label??''),length:optionalMm(carton.lengthMm,'Length'),width:optionalMm(carton.widthMm,'Width'),height:optionalMm(carton.heightMm,'Height'),gross:carton.grossGrams==null?null:grams(carton.grossGrams),lines:0};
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
 let mm3=0, gross=0, missing=0, missingVolume=0;
 const doorFailures=[],doorUnknown=[];
 for(const [id,box] of physical){
  if([box.length,box.width,box.height].some(v=>v===null))missingVolume++;else mm3+=box.length*box.width*box.height;
  if(box.gross==null)missing++;else gross+=box.gross;
  const sides=[box.width,box.length].filter(v=>v!==null);
  if((box.height!==null&&box.height>doorH)||(sides.length===2&&sides.every(v=>v>doorW)))doorFailures.push({id,label:box.label});
  else if(box.height===null||!sides.some(v=>v<=doorW))doorUnknown.push({id,label:box.label});
 }
 return {quantities,physicalCount:physical.size,volumeM3:missingVolume?null:mm3/1e9,knownVolumeM3:mm3/1e9,missingVolume,volumeFits:mm3/1e9>volumeLimitM3?false:missingVolume?null:true,
   knownGrossGrams:gross,missingGross:missing,payloadState:gross>payload?'Over limit':missing?'Unknown':'Within limit',
   doorState:doorFailures.length?'Does not fit upright':doorUnknown.length?'Door clearance unknown':'Upright door sizes pass',doorFailures,doorUnknown,
   statement:'Measurements only. Physical loading and release are not confirmed.'};
}
