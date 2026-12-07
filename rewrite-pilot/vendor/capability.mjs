const scope=['legalVendor','site','category'];
const same=(a,b)=>scope.every(k=>typeof a?.[k]==='string'&&a[k]&&a[k]===b?.[k]);
function date(value){
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(value)||!Number.isFinite(Date.parse(value+'T00:00:00Z'))||new Date(value+'T00:00:00Z').toISOString().slice(0,10)!==value)throw new TypeError('Use valid evidence dates.');
 return value;
}
export function vendorReview({target,asOf,knownAt,declarations,certificates}){
 if(target?.practice!==true||!same(target,target))throw new TypeError('Select the exact practice vendor, site and category.');
 const cutoff=date(asOf), known=date(knownAt);
 const current=declarations.filter(entry=>same(target,entry)&&date(entry.effective)<=cutoff&&date(entry.recorded)<=known);
 if(current.some(entry=>!Number.isSafeInteger(entry.quantity)||entry.quantity<0||entry.unit!=='pieces/month'||!entry.source?.trim()))throw new TypeError('Check evidence source and declared capacity units.');
 const newest=current.reduce((value,row)=>row.effective>value?row.effective:value,'');
 const latest=current.filter(entry=>entry.effective===newest);
 const values=[...new Set(latest.map(entry=>entry.quantity))].sort((a,b)=>a-b);
 const reviewed=latest.filter(entry=>entry.reviewedAt&&date(entry.reviewedAt)>=entry.recorded&&entry.reviewedAt<=known);
 const certs=certificates.filter(entry=>same(target,entry)&&date(entry.validFrom)<=cutoff&&date(entry.validThrough)>=cutoff&&date(entry.recorded)<=known&&(!entry.revokedAt||date(entry.revokedAt)>cutoff||!entry.revocationKnownAt||date(entry.revocationKnownAt)>known));
 const issuer=certs.some(entry=>entry.issuerChecked===true&&entry.checkedAt&&date(entry.checkedAt)<=known&&entry.checkedAt>=entry.recorded);
 return {declared:values,reviewed:values.length===1&&reviewed.length?values[0]:null,
  capacity:values.length>1?'Conflicting declarations':values.length?'Declaration on file':'No declaration for this site and cutoff',
  certificate:issuer?'Practice issuer check recorded':certs.length?'Document on file; issuer not verified':'No current document for this site',
  buyerApproval:'Not recorded',booking:'Not booked'};
}
