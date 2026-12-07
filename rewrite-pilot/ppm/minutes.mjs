import {reviewMeeting} from './readiness.mjs';

const prefix='vesa.rewrite.practice.ppm.minutes.v1.';
const scopeKeys=['orderId','revision','site','sourceCheckId','quantity','practice'];
const sameScope=(one,two)=>scopeKeys.every(k=>one?.[k]===two?.[k])&&one?.practice===true;
const checkNames=['sample','materials','measurements','safety'];

export function buildMinutes({basis,active,criteria,recorded,at,id,parent=null,quantity=basis?.quantity,condition=null,lot='Navy practice lot',signer=''}){
 if(!sameScope(basis,active)||!/^[a-zA-Z0-9-]{1,80}$/.test(id)||!Number.isFinite(Date.parse(at)))throw new TypeError('Open a current practice record before saving.');
 if(parent&&(!sameScope(parent.scope,basis)||parent.format!==1||!Number.isSafeInteger(parent.revision)||parent.revision<1||parent.revision>=9999||parent.id===id))throw new TypeError('The parent minutes do not match this order.');
 if(typeof lot!=='string'||!lot.trim()||lot.trim().length>80||typeof signer!=='string'||signer.trim().length>100)throw new TypeError('Check the lot and signer reference.');
 if(parent?.lot&&parent.lot!==lot.trim())throw new TypeError('An amendment must keep the original lot. Start a new draft for another lot.');
 const scope=Object.fromEntries(scopeKeys.map(k=>[k,basis[k]]));
 const checks=Object.fromEntries(checkNames.map(k=>[k,criteria[k]]));
 const scopedCondition=recorded==='Conditional GO'&&condition?{
  limit:condition.limit,expires:condition.expires,by:String(condition.by??'').slice(0,100),reason:String(condition.reason??'').slice(0,140)
 }:null;
 reviewMeeting({basis:scope,active,criteria:checks,recorded,quantity,condition:scopedCondition,at});
 return {format:1,id,at,scope,lot:lot.trim(),signer:signer.trim(),checks,recorded,quantity,condition:scopedCondition,parentId:parent?.id??null,revision:(parent?.revision??0)+1};
}
export function reviewMinutes(minutes,active,{asOf=minutes?.at}={}){
 if(minutes?.format!==1||!minutes.scope||!minutes.checks)throw new TypeError('This practice copy could not be opened.');
 return reviewMeeting({basis:minutes.scope,active,criteria:minutes.checks,recorded:minutes.recorded,quantity:minutes.quantity??minutes.scope.quantity,condition:minutes.condition??null,at:asOf});
}
export const blankAmendment=()=>({recorded:'Not recorded',criteria:Object.fromEntries(checkNames.map(k=>[k,'Pending']))});
export function saveMinutes(storage, minutes){
 const key=prefix+minutes.id;
 if(storage.getItem(key)!==null)throw new Error('This saved version already exists.');
 storage.setItem(key,JSON.stringify(minutes));
}
export function listMinutes(storage, basis){
 const copies=[];
 for(let i=0;i<storage.length;i++){
  const key=storage.key(i);
  if(!key?.startsWith(prefix))continue;
  try{
   const record=JSON.parse(storage.getItem(key));
   if(record?.format===1&&sameScope(record.scope,basis)&&key===prefix+record.id)copies.push(record);
  }catch{/* An unreadable copy must not hide other saved versions. */}
 }
 return copies.sort((a,b)=>b.at.localeCompare(a.at)||b.revision-a.revision);
}
