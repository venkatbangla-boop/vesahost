import {costing} from './calculate.mjs';
const fields=['style','colour','size'];
const scopes=['Sewing only','Cut and sew','Cut, make and pack'];
const rateBases=['Saleable pieces','Processed pieces','Ordered pieces'];
const curr=['USD','EUR','GBP','BDT','INR','MXN'];
const units=['Per piece','Per dozen'];
const day=value=>{
 if(!/^\d{4}-\d\d-\d\d$/.test(value))throw Error('Enter a date.');
 const d=new Date(value+'T00:00Z');
 if(!Number.isFinite(+d)||d.toISOString().slice(0,10)!==value)throw Error('Enter a valid date.');
 return value;
};
const cents=(v,label,allowZero=true)=>{
 if(typeof v!=='string'||!/^(0|[1-9]\d{0,7})(\.\d{1,2})?$/.test(v))throw Error('Enter '+label+' with up to two decimal places.');
 const [w,f='']=v.split('.'),n=Number(w)*100+Number(f.padEnd(2,'0'));
 if(!allowZero&&!n)throw Error('Enter a positive '+label+'.');
 return n;
};
function quote(q){
 if(!curr.includes(q.currency)||!units.includes(q.unit)||!scopes.includes(q.scope)||!rateBases.includes(q.rateBasis))throw Error('Choose currency, unit, work included and billing basis.');
 const asOf=day(q.asOf),validThrough=day(q.validThrough);
 if(validThrough<asOf)throw Error('Quote validity cannot end before the quote date.');
 return {currency:q.currency,unit:q.unit,scope:q.scope,rateBasis:q.rateBasis,asOf,validThrough,cents:cents(q.amount,'a quote amount',false)};
}
const qty=v=>{
 if(typeof v!=='string'||!/^[1-9]\d{0,8}$/.test(v))throw Error('Enter a whole saleable piece count.');
 return Number(v);
};
function ref(v,label,max){
 if(typeof v!=='string'||!v.trim()||v.trim().length>max||/[\x00-\x1f]/.test(v))throw Error('Enter '+label+'.');
 return v.trim();
}
export function checkedCosts(po,input){
 const row=po?.practice===true&&po.sourceCheckId&&po.rows?.find(v=>fields.every(k=>input.variant?.[k]===v[k]));
 if(!row)throw Error('Choose a variant from the current checked PO.');
 const variant=Object.fromEntries(fields.map(k=>[k,row[k]])),revision=ref(input.revision,'a costing revision',45);
 const normalized=input.saleable===''?null:qty(input.saleable),costDate=day(input.date);
 if(normalized!==null)ref(input.countRef,'a saleable count reference',100);
 if(!curr.includes(input.costCurrency))throw Error('Choose the cost currency.');
 const amounts=costing({practice:true,orderCents:cents(input.cost,'the order cost'),ordered:row.quantity,saleable:normalized,baseCents:0,feeBasisPoints:0,feeBasis:'base'});
 const main=input.main?.amount?quote(input.main):null, alternate=input.alternate?.amount?quote(input.alternate):null;
 const state=q=>q.asOf>costDate?'Not yet valid':q.validThrough<costDate?'Expired':'Current';
 let compare={text:'Add two quotes to compare.',a:null,b:null};
 if(main&&alternate){
  if(state(main)!=='Current'||state(alternate)!=='Current')compare.text='Not comparable: check quote dates.';
  else if(main.currency!==alternate.currency)compare.text='Not comparable: different currencies. No exchange rate applied.';
  else if(main.scope!==alternate.scope)compare.text='Not comparable: different work included.';
  else if(main.rateBasis!==alternate.rateBasis)compare.text='Not comparable: different billing basis.';
  else{
   const factor=q=>q.unit==='Per piece'?12:1, a=main.cents*factor(main),b=alternate.cents*factor(alternate);
   compare={text:a===b?'Same rate':'Comparable on the same basis',a:a/100,b:b/100,currency:main.currency};
  }
 }
 let fee=null;
 if(input.feeRate!==''||input.basePrice!==''){
  const baseCents=cents(input.basePrice,'a private base price',false),feeBasisPoints=cents(input.feeRate,'a private percentage');
  const f=costing({practice:true,orderCents:0,ordered:row.quantity,saleable:null,baseCents,feeBasisPoints,feeBasis:input.feeBasis});
  fee={amount:f.privateFeeCents/100,price:f.privateTotalCents/100,basis:input.feeBasis};
 }
 return {revision,variant,costDate,ordered:row.quantity,saleable:normalized,costCurrency:input.costCurrency,perOrdered:amounts.perOrdered,perSaleable:amounts.perSaleable,
  compare,fee,mainState:main?state(main):null,recipient:main&&state(main)==='Current'?{revision,variant,ordered:row.quantity,currency:main.currency,unit:main.unit,
  scope:main.scope,rateBasis:main.rateBasis,rate:main.cents/100,asOf:main.asOf,validThrough:main.validThrough}:null};
}
const key=po=>'vesa.rewrite.costing.v1:'+po.sourceCheckId;
const clean=input=>Object.fromEntries(['variant','revision','saleable','countRef','date','costCurrency','cost','main','alternate','feeRate','basePrice','feeBasis'].map(k=>[k,input[k]]));
function copies(storage,po){
 const rows=JSON.parse(storage.getItem(key(po))??'[]');
 if(!Array.isArray(rows)||rows.length>50||rows.some((r,i)=>r.version!==i+1||r.source!==po.sourceCheckId))throw Error('Cannot read saved costings for this PO.');
 return rows;
}
export const savedCostings=(storage,po)=>copies(storage,po).map(({version,input})=>({version,revision:input.revision}));
export function saveCosting(storage,po,input){
 const result=checkedCosts(po,input),rows=copies(storage,po);
 if(rows.length>=50)throw Error('This checked PO has reached 50 costing copies.');
 if(rows.some(r=>r.input.revision.trim().toLowerCase()===result.revision.toLowerCase()))throw Error('Use a new costing revision. The saved version stays unchanged.');
 const version=rows.length+1;
 storage.setItem(key(po),JSON.stringify([...rows,{version,source:po.sourceCheckId,input:clean(input)}]));
 return version;
}
export function openCosting(storage,po,version){
 const item=copies(storage,po).find(r=>r.version===version);
 if(!item)throw Error('Select a saved costing for this PO.');
 return {version,input:item.input,result:checkedCosts(po,item.input)};
}
