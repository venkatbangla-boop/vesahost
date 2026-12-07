export const maxLegacyTnaBytes=2*1024*1024;
const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const accepted=new Set(['TNA360-ORDERPLAN-1.0.0','TNA360-ORDERPLAN-1.1.0']);
const text=value=>{
 if(typeof value!=='string'||value.length>120||/[\u0000-\u001f]/.test(value))throw Error('The saved plan reference could not be read.');
 return value.trim();
};
function integrityString(record){
 const input=JSON.stringify(record);
 let word=0x811c9dc5;
 for(let i=0;i<input.length;i++)word=Math.imul(word^input.charCodeAt(i),0x01000193);
 return (word>>>0).toString(16);
}
export function previewLegacyTna(source){
 let payload;
 try{payload=JSON.parse(source);}catch{throw Error('This saved plan could not be read.');}
 if(payload?.format!=='VESA-TNA'||!accepted.has(payload.schemaVersion)||payload.schemaVersion!==payload.record?.schemaVersion||!object(payload.record))throw Error('Choose a supported T&A saved copy.');
 const {record}=payload;
 if(typeof payload.checksum!=='string'||integrityString(record)!==payload.checksum)throw Error('This saved copy appears incomplete or changed.');
 const order=record.order;
 if(!object(order)||!Array.isArray(order.poNumbers)||order.poNumbers.length>30||
    !Number.isSafeInteger(order.totalQty)||order.totalQty<0)throw Error('Order details could not be read from this copy.');
 const exFactory=text(record.commitments?.buyerRequiredExFactory??'');
 if(exFactory){
  const stamp=Date.parse(exFactory+'T00:00:00Z');
  if(!/^\d{4}-\d{2}-\d{2}$/.test(exFactory)||!Number.isFinite(stamp)||new Date(stamp).toISOString().slice(0,10)!==exFactory)throw Error('The saved target date could not be read.');
 }
 return {po:order.poNumbers.map(text).filter(Boolean).join(', ')||'Not recorded',pieces:String(order.totalQty),target:exFactory||'Not recorded'};
}
