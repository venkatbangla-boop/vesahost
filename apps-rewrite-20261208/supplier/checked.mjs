import {compareSuppliers} from './compare.mjs';
const dimensions=[['spec','Specification revision'],['currency','Currency'],['unit','Unit'],['chargeScope','Charge scope']];
export const options={currency:['USD','EUR','GBP','BDT','INR','MXN'],unit:['kg','metre','yard','piece'],chargeScope:['Ex works','FOB','Delivered to named site']};
function field(value,label,max=90){
 if(typeof value!=='string'||!value.trim()||value.trim().length>max||/[\x00-\x1f]/.test(value))throw Error('Enter '+label+'.');
 return value.trim();
}
const date=s=>{
 if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s)||!Number.isFinite(Date.parse(s+'T00:00Z'))||new Date(s+'T00:00Z').toISOString().slice(0,10)!==s)throw Error('Enter a valid date.');
 return s;
};
function scaled(v,label,whole=false){
 if(typeof v!=='string'||!(whole?/^(0|[1-9]\d{0,6})$/:/^(0|[1-9]\d{0,6})(\.\d{1,4})?$/).test(v))throw Error('Enter '+label+' '+(whole?'as a whole number.':'with up to four decimal places.'));
 const [w,f='']=v.split('.');return whole?Number(w):Number(w)*10000+Number(f.padEnd(4,'0'));
}
export function checkedComparison(input){
 const asOf=date(input.asOf),revision=field(input.revision,'a comparison revision',40);
 if(!Array.isArray(input.quotes)||input.quotes.length!==2)throw Error('Enter two quotes.');
 const quotes=input.quotes.map((q,i)=>{
  for(const k of Object.keys(options))if(!options[k].includes(q[k]))throw Error('Choose a '+k+'.');
  const issue=date(q.issue), validThrough=date(q.validThrough);
  if(validThrough<issue)throw Error('Validity cannot end before the quote date.');
  const unitPrice=scaled(q.unitPrice,'a price');
  if(!unitPrice)throw Error('Enter a positive price.');
  const orderQuantity=scaled(q.orderQuantity,'the quantity priced',true),minimum=scaled(q.minimum,'the minimum quantity',true);
  if(!orderQuantity)throw Error('Enter a positive quantity priced.');
  return {id:i?'B':'A',spec:field(q.spec,'the specification revision'),currency:q.currency,unit:q.unit,
   chargeScope:q.chargeScope,deliveryPoint:field(q.deliveryPoint,'the named place'),orderQuantity,minimum,unitPrice,
   unitCharges:q.charges===''?null:scaled(q.charges,'extra charges per unit'),issue,validThrough,
   source:field(q.source,'a private source reference',100)};
 });
 const out=compareSuppliers({practice:true,asOf,quotes});
 const differences=dimensions.filter(([k])=>quotes[0][k]!==quotes[1][k]).map(([,label])=>label);
 if(quotes[0].deliveryPoint!==quotes[1].deliveryPoint)differences.push('Named place');
 if(quotes[0].orderQuantity!==quotes[1].orderQuantity)differences.push('Quantity priced');
 const rows=out.rows.map((raw,i)=>({...raw,issued:quotes[i].issue,validThrough:quotes[i].validThrough,minimum:quotes[i].minimum,
  orderQuantity:quotes[i].orderQuantity,status:quotes[i].issue>asOf?'Not yet valid':raw.status}));
 const matched=!differences.length&&rows.every(r=>r.status==='Usable in practice');
 if(!matched)for(const row of rows)row.relative=null;
 const reason=differences.length?'Different quote basis: '+differences.map(v=>v.toLowerCase()).join(', ')+'. No rate ranking.':matched
  ? 'Same quoted basis. Compare price plus listed extra charges; not a purchase decision.'
  : 'Check quote dates, minimum quantity or unknown charges. No rate ranking.';
 return {asOf,revision,matched,reason,rows,spec:quotes[0].spec};
}
export const journalKey='vesa.rewrite.supplier.comparisons.v1';
function copies(storage){
 const rows=JSON.parse(storage.getItem(journalKey)??'[]');
 if(!Array.isArray(rows)||rows.length>40||rows.some((r,i)=>r.version!==i+1))throw Error('Saved comparisons cannot be read.');
 return rows;
}
export const listComparisons=storage=>copies(storage).map(r=>({version:r.version,revision:r.input.revision}));
export function saveComparison(storage,input){
 const r=checkedComparison(input),all=copies(storage);
 if(all.length>=40)throw Error('This device already has 40 saved comparisons.');
 if(all.some(x=>x.input.revision.trim().toLowerCase()===r.revision.toLowerCase()))throw Error('Use a new revision. The earlier comparison stays unchanged.');
 const version=all.length+1;storage.setItem(journalKey,JSON.stringify([...all,{version,input}]));return version;
}
export function openComparison(storage,version){
 const row=copies(storage).find(x=>x.version===version);if(!row)throw Error('Select a saved comparison.');
 return {...row,result:checkedComparison(row.input)};
}
export function shareRows(result){
 return [['Comparison revision',result.revision],['Reviewed on',result.asOf],
  ['Status',result.matched?'Comparable on the stated basis':'Not comparable'],
  ['Finding',result.reason],
  ['Quote A',result.rows[0].status],['Quote B',result.rows[1].status],
  ['Decision','Practice only — no supplier approved and nothing purchased']];
}
