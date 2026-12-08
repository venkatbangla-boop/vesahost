import {reviewQuotes} from './quotes.mjs';
export const freightKey=po=>'vesa.rewrite.freight.snapshots.v1:'+po.sourceCheckId;
export const currencies=['USD','EUR','GBP','BDT','INR','MXN'];
export const services=['Sea','Air','Road'];
export const units=['Per container','Per shipment','Per kg'];
export const charges=['Main freight only','Main freight plus listed charges','Door to door'];
export const cutoffNames=['Documents','Cargo gate-in','VGM'];
function text(v,label,max=90){
 if(typeof v!=='string'||!v.trim()||v.trim().length>max||/[\x00-\x1f]/.test(v))throw Error('Enter '+label+'.');return v.trim();
}
function utc(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2})?(Z|[+-]\d{2}:\d{2})$/.test(value))throw Error('Enter a time with its offset, e.g. 2026-12-02T18:30Z.');
 const day=value.slice(0,10),epoch=Date.parse(day+'T00:00Z'),t=Date.parse(value);
 if(!Number.isFinite(epoch)||new Date(epoch).toISOString().slice(0,10)!==day||!Number.isFinite(t))throw Error('Enter a valid date and time.');
 return new Date(t).toISOString().replace('.000Z','Z');
}
function money(v){
 if(v==='')return null;
 if(typeof v!=='string'||!/^(0|[1-9]\d{0,7})(\.\d{1,2})?$/.test(v))throw Error('Enter a total with up to two decimal places, or leave it unknown.');
 const [w,f='']=v.split('.');return Number(w)*100+Number(f.padEnd(2,'0'));
}
const match=(a,b,fields)=>fields.every(k=>a[k]===b[k]);
export function checkedFreight(po,input){
 if(po?.practice!==true||!po.sourceCheckId)throw Error('Open Freight from a current checked PO.');
 const packing=text(input.packing,'packing revision',45),shipmentId=text(input.shipment,'shipment reference',45),revision=text(input.revision,'review revision',40);
 const lane=text(input.lane,'the route'),equipment=text(input.equipment,'equipment or load type'),asOf=utc(input.asOf);
 if(!services.includes(input.mode))throw Error('Choose transport mode.');
 if(!Array.isArray(input.quotes)||input.quotes.length!==2)throw Error('Enter two freight quotes.');
 const quotes=input.quotes.map((q,i)=>{
  if(!currencies.includes(q.currency)||!units.includes(q.rateUnit)||!charges.includes(q.chargeScope))throw Error('Choose each quote’s currency, rate unit and charge scope.');
  return {id:i?'B':'A',revision:text(q.revision,'a quote revision',40),lane,equipment,mode:input.mode,currency:q.currency,
   rateUnit:q.rateUnit,chargeScope:q.chargeScope,amountCents:money(q.amount),validThrough:utc(q.validThrough)};
 });
 let evidence=null,history='No written carrier evidence recorded';
 if(input.evidence?.source){
  const e=input.evidence;
  const info={poRevision:text(e.poRevision,'the evidence PO revision',40),shipmentId:text(e.shipment,'the evidence shipment reference',45),packing:text(e.packing,'the evidence packing revision',45),
   quoteId:e.quoteId,quoteRevision:text(e.revision,'the evidence quote revision',40),recordedAt:utc(e.at),source:text(e.source,'a private carrier reference',100)};
  const q=quotes.find(q=>q.id===info.quoteId);
  if(!q||!match({poRevision:po.revision,shipmentId,packing,quoteRevision:q.revision},info,['poRevision','shipmentId','packing','quoteRevision']))history='Written evidence refers to a different PO, shipment, packing or quote revision';
  else if(info.recordedAt>asOf)history='Written evidence was not known at this cutoff';
  else{evidence=info;history='Written practice evidence on file; not a carrier booking';}
 }
 const out=reviewQuotes({quotes,asOf,shipment:{practice:true,poRevision:po.revision,shipmentId},evidence});
 const checks=cutoffNames.map((name,i)=>{
  const c=input.cutoffs?.[i];
  if(!c?.due&&!c?.actual)return {name,status:'Not recorded'};
  if(!c.due)throw Error('Enter the '+name+' cutoff before recording the actual.');
  const due=utc(c.due),actual=c.actual?utc(c.actual):null;
  return {name,status:!actual?'Waiting for evidence':actual>asOf?'Not known at this review':actual>due?'Late':'On time',due,actual:actual&&actual<=asOf?actual:null};
 });
 return {...out,asOf,revision,packing,shipmentId,lane,equipment,mode:input.mode,history,checks,orderId:po.orderId,poRevision:po.revision,execution:'No carrier booking submitted'};
}
function journal(storage,po){
 const r=JSON.parse(storage.getItem(freightKey(po))??'[]');
 if(!Array.isArray(r)||r.length>50||r.some((x,i)=>x.version!==i+1||x.sourceCheckId!==po.sourceCheckId))throw Error('Could not read saved freight reviews.');
 return r;
}
export const listFreight= (storage,po)=>journal(storage,po).map(x=>({version:x.version,rev:x.input.revision}));
export function saveFreight(storage,po,input){
 const r=checkedFreight(po,input),rows=journal(storage,po);
 if(rows.length>=50)throw Error('This checked PO already has 50 reviews.');
 if(rows.some(x=>x.input.revision.trim().toLowerCase()===r.revision.toLowerCase()))throw Error('Use a new review revision. Earlier reviews stay frozen.');
 const version=rows.length+1;storage.setItem(freightKey(po),JSON.stringify([...rows,{version,sourceCheckId:po.sourceCheckId,input}]));return version;
}
export function openFreight(storage,po,version){
 const r=journal(storage,po).find(x=>x.version===version);
 if(!r)throw Error('Open a saved freight review.');return {...r,result:checkedFreight(po,r.input)};
}
export function freightRows(r){
 return [['Purchase Order',r.orderId],['PO revision',r.poRevision],['Shipment reference',r.shipmentId],['Declared packing revision',r.packing],
 ['Review revision',r.revision],['Reviewed through (UTC)',r.asOf],['Comparison',r.state],...r.checks.map(c=>[c.name,c.status]),
 ['Carrier evidence',r.history],['Booking','No carrier booking submitted']];
}
