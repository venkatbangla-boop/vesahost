export const maximumReferenceBytes=24*1024*1024;
const object=value=>value!==null&&typeof value==='object'&&!Array.isArray(value);
const field=value=>{
 if(typeof value!=='string'||value.length>500)throw Error('A meeting reference could not be read.');
 return value.trim();
};
export function readLegacyReference(text){
 let envelope;
 try{envelope=JSON.parse(text);}catch{throw Error('This saved meeting could not be opened.');}
 if(!object(envelope)||envelope.format!=='VESA-PPM'||envelope.schema!==2)throw Error('Choose a supported PPM saved copy.');
 const record=envelope.record;
 if(!object(record)||!object(record.meta)||!object(record.statuses)||
    !/^PPM-[a-zA-Z0-9_-]{1,100}$/.test(record.id??'')||typeof record.id!=='string')throw Error('This saved meeting is incomplete.');
 if(record.training!==true)throw Error('Only practice copies can be previewed in this version. Your original was not changed.');
 if(typeof record.version!=='string'||!/^5\./.test(record.version))throw Error('This saved meeting uses a different format.');
 if(typeof record.updatedAt!=='string'||!Number.isFinite(Date.parse(record.updatedAt)))throw Error('The saved date could not be read.');
 const po=field(record.meta.po),style=field(record.meta.style),quantity=field(record.meta.orderQty);
 return {po,style,quantity,saved:record.updatedAt.slice(0,10)};
}
