import {reopenCheck} from './snapshot.mjs';
const keyOf=row=>JSON.stringify([row.style,row.colour,row.size]);
const word=(v,max)=>typeof v==='string'&&v.trim()===v&&v.length>0&&v.length<=max&&!/[\u0000-\u001f]/.test(v);
const scopeFields=['orderId','revision','site','sourceCheckId','practice'];
const projected=s=>Object.fromEntries(scopeFields.map(k=>[k,k==='sourceCheckId'?s.id:s[k]]));
const same=(a,b)=>a?.practice===true&&scopeFields.every(k=>a[k]===b?.[k]);
const date=v=>typeof v==='string'&&/^\d{4}-\d\d-\d\dT\d\d:\d\d(?::\d\d)?Z$/.test(v)&&Number.isFinite(Date.parse(v))&&new Date(v).toISOString().slice(0,10)===v.slice(0,10);
function reviewable(copy){
 const po=reopenCheck(copy);
 if(po.check.status!=='Quantities match')throw Error('Resolve quantity differences before recording acknowledgment.');
 return po;
}
/** A practice record captures documentary scope only, not factory authentication or production authorization. */
export function recordAcknowledgment(copy,input){
 const po=reviewable(copy),scope=projected(po);
 if(!same(scope,input?.scope))throw Error('Evidence does not match this checked PO, revision and factory.');
 if(!word(input.actor,80)||!word(input.source,160)||!date(input.at)||!date(input.knownAt)||Date.parse(input.knownAt)<Date.parse(input.at))throw Error('Record who acknowledged, the source, and valid evidence dates.');
 if(!Array.isArray(input.lines)||!input.lines.length||input.lines.length>60)throw Error('Enter the quantities covered by this evidence.');
 const allowed=new Map(po.draft.map(r=>[keyOf(r),r.quantity])),counts=new Map();
 for(const row of input.lines){
  const key=keyOf(row);
  if(counts.has(key)||!allowed.has(key)||!Number.isSafeInteger(row.quantity)||row.quantity<=0||row.quantity>allowed.get(key))throw Error('An acknowledgment line is duplicated or outside the checked PO.');
  counts.set(key,row.quantity);
 }
 return {format:1,scope,actor:input.actor,source:input.source,at:input.at,knownAt:input.knownAt,lines:input.lines.map(({style,colour,size,quantity})=>({style,colour,size,quantity}))};
}
export function assessAcknowledgment(copy,evidence,asOf){
 const po=reviewable(copy),scope=projected(po);
 if(!evidence)return {state:'Not recorded',externalVerified:false,productionAuthorized:false};
 if(!date(asOf))throw Error('Enter a valid review date.');
 if(evidence.format!==1||!same(scope,evidence.scope))return {state:'Out of date or different scope',externalVerified:false,productionAuthorized:false};
 const valid=recordAcknowledgment(po,evidence);
 if(Date.parse(valid.knownAt)>Date.parse(asOf))return {state:'Not recorded at review time',externalVerified:false,productionAuthorized:false};
 const counts=new Map(valid.lines.map(r=>[keyOf(r),r.quantity]));
 const rows=po.draft.map(row=>({...row,covered:counts.get(keyOf(row))??0}));
 return {state:rows.every(r=>r.covered===r.quantity)?'Full scope recorded · practice only':'Partial scope recorded · practice only',rows,externalVerified:false,productionAuthorized:false};
}
