export const vendorKey='vesa.rewrite.vendor.ledger.v1';
export const kinds=['Capacity declaration','Capacity review','Certificate review'];
export const categories=['Knit tops','Woven tops','Bottoms','Outerwear'];
const keyFields=['vendor','site','category'];
function str(s,label,max=80){
 if(typeof s!=='string'||!s.trim()||s.trim().length>max||/[\x00-\x1f]/.test(s))throw Error('Enter '+label+'.');return s.trim();
}
function date(v){
 if(typeof v!=='string'||!/^\d{4}-\d\d-\d\d$/.test(v)||!Number.isFinite(Date.parse(v))||new Date(v).toISOString().slice(0,10)!==v)throw Error('Enter a valid date.');
 return v;
}
function scope(input){
 if(!categories.includes(input.category))throw Error('Select a category.');
 return {vendor:str(input.vendor,'a vendor name'),site:str(input.site,'the physical site'),category:input.category};
}
const equals=(a,b)=>keyFields.every(k=>a[k].toLowerCase()===b[k].toLowerCase());
function ledger(storage){
 const data=JSON.parse(storage.getItem(vendorKey)??'{"events":[],"copies":[]}');
 if(!Array.isArray(data.events)||!Array.isArray(data.copies)||data.events.length>250||data.copies.length>60||
  data.events.some((r,i)=>r.id!==i+1)||data.copies.some((r,i)=>r.version!==i+1))throw Error('Could not read the saved vendor evidence.');
 return data;
}
const store=(storage,data)=>storage.setItem(vendorKey,JSON.stringify(data));
export function addVendorEvidence(storage,input){
 const data=ledger(storage),where=scope(input);
 if(data.events.length>=250)throw Error('This device already has 250 evidence entries.');
 if(!kinds.includes(input.kind))throw Error('Select an evidence type.');
 const at=date(input.at),known=date(input.known);
 if(known<at)throw Error('The evidence cannot be known before its effective date.');
 const row={id:data.events.length+1,scope:where,kind:input.kind,at,known,ref:str(input.ref,'a private evidence reference',100)};
 if(input.kind==='Capacity declaration'){
  if(!/^[1-9]\d{0,7}$/.test(input.pieces))throw Error('Enter positive whole pieces per month.');
  row.pieces=Number(input.pieces);
 }
 if(input.kind==='Capacity review'){
  row.declaration=Number(input.declaration);
  const target=data.events.find(e=>e.id===row.declaration&&e.kind==='Capacity declaration'&&equals(e.scope,where));
  if(!target||target.known>known||target.at>at)throw Error('Review a declaration already known for this exact site and category.');
  if(!['Reviewed in practice','Withdrawn'].includes(input.result))throw Error('Choose a practice review result.');
  row.result=input.result;
 }
 if(input.kind==='Certificate review'){
  row.issuer=str(input.issuer,'the certificate issuer');
  row.expiry=date(input.expiry);
  if(row.expiry<at)throw Error('Certificate expiry cannot precede its issue date.');
  if(!['Document only','Issuer evidence recorded','Withdrawn'].includes(input.result))throw Error('Choose a certificate evidence result.');
  row.result=input.result;
 }
 if(data.events.some(e=>equals(e.scope,row.scope)&&e.kind===row.kind&&e.at===at&&e.known===known&&e.ref===row.ref))throw Error('This evidence entry already exists.');
 data.events.push(row);store(storage,data);return row.id;
}
export function listVendorDeclarations(storage,input){
 const where=scope(input);
 return ledger(storage).events.filter(e=>e.kind==='Capacity declaration'&&equals(e.scope,where)).map(e=>({id:e.id,at:e.at,pieces:e.pieces}));
}
export function vendorReview(storage,input,expected=null){
 const data=ledger(storage),s=scope(input),cutoff=date(input.cutoff);
 if(expected!==null&&expected!==data.events.length)throw Error('Evidence changed. Run the review again.');
 const rows=data.events.filter(e=>equals(s,e.scope)&&e.at<=cutoff&&e.known<=cutoff);
 const latest=items=>{const date=items.map(x=>x.at).sort().at(-1);return items.filter(x=>x.at===date);};
 const declared=latest(rows.filter(e=>e.kind==='Capacity declaration'));
 const conflict=new Set(declared.map(x=>x.pieces)).size>1;
 let capacity='No known declaration';
 if(conflict)capacity='Conflicting declarations';
 if(!conflict&&declared.length){
  const review=latest(rows.filter(e=>e.kind==='Capacity review'&&declared.some(d=>d.id===e.declaration)));
  const outcomes=new Set(review.map(r=>r.result));
  capacity=outcomes.size>1?'Conflicting reviews':review[0]?.result??'Declared only';
 }
 const certs=latest(rows.filter(e=>e.kind==='Certificate review'));
 const outcomes=new Set(certs.map(c=>c.result+'|'+c.expiry+'|'+c.issuer.toLowerCase()));
 const cert=certs[0];
 const certificate=outcomes.size>1?'Conflicting certificate evidence':!cert?'No certificate for this site and category':
  cert.result==='Withdrawn'?'Withdrawn':cert.expiry<cutoff?'Expired':cert.result;
 return {scope:s,cutoff,eventCount:data.events.length,capacity,values:[...new Set(declared.map(e=>e.pieces))].sort((a,b)=>a-b),certificate,
 buyerAcceptance:'Not established',commitment:'Not booked'};
}
export function saveVendorReview(storage,input,expected){
 const snap=vendorReview(storage,input,expected),data=ledger(storage);
 if(data.copies.length>=60)throw Error('This device already has 60 saved reviews.');
 const version=data.copies.length+1;data.copies.push({version,snap});store(storage,data);return version;
}
export const listVendorReviews=storage=>ledger(storage).copies.map(r=>({version:r.version,site:r.snap.scope.site,cutoff:r.snap.cutoff}));
export function openVendorReview(storage,version){
 const r=ledger(storage).copies.find(x=>x.version===version);if(!r)throw Error('Open a saved review.');return r;
}
export function vendorRows(r,privateView=false){
 const rows=[['Vendor',r.scope.vendor],['Site',r.scope.site],['Category',r.scope.category],['Review date',r.cutoff],['Capacity evidence',r.capacity]];
 if(privateView)rows.push(['Declared pieces per month',r.values.length?r.values.map(n=>n.toLocaleString('en')).join(' / '):'Not recorded']);
 return [...rows,['Certificate evidence',r.certificate],['Buyer acceptance',r.buyerAcceptance],['Capacity commitment',r.commitment]];
}
