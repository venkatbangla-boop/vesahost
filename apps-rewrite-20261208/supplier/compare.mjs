const basis=['spec','currency','unit','chargeScope','orderQuantity'];
function date(s){
 if(typeof s!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(s)||!Number.isFinite(Date.parse(s+'T00:00:00Z'))||new Date(s+'T00:00:00Z').toISOString().slice(0,10)!==s)throw new TypeError('Enter a valid quote date.');
 return s;
}
const amount=n=>Number.isSafeInteger(n)&&n>=0&&n<=1e11;
export function compareSuppliers({practice,quotes,asOf}){
 if(practice!==true||!Array.isArray(quotes)||quotes.length<2||quotes.length>100)throw new TypeError('Select at least two practice quotations.');
 const cutoff=date(asOf),ids=new Set();
 const rows=quotes.map(quote=>{
  if(!quote.id||ids.has(quote.id)||basis.slice(0,-1).some(k=>typeof quote[k]!=='string'||!quote[k].trim())||
   !Number.isSafeInteger(quote.orderQuantity)||quote.orderQuantity<1||!Number.isSafeInteger(quote.minimum)||quote.minimum<0||
   !amount(quote.unitPrice)||(quote.unitCharges!==null&&!amount(quote.unitCharges)))throw new TypeError('Check the quote, unit, price and minimum quantity.');
  ids.add(quote.id);
  const expired=date(quote.validThrough)<cutoff;
  const moq=quote.orderQuantity<quote.minimum;
  return {id:quote.id,currency:quote.currency,unit:quote.unit,price:quote.unitPrice,
   total:quote.unitCharges==null?null:quote.unitPrice+quote.unitCharges,
   status:expired?'Expired':moq?'Below minimum':quote.unitCharges==null?'Charges unknown':'Usable in practice'};
 });
 const matched=quotes.every(q=>basis.every(k=>q[k]===quotes[0][k]));
 const comparable=matched&&rows.every(row=>row.status==='Usable in practice');
 const minimum=comparable?Math.min(...rows.map(row=>row.total)):null;
 return {state:comparable?'Comparable on listed basis':'Not comparable',rows:rows.map(row=>({...row,relative:minimum===null?null:row.total-minimum})),
   reason:!matched?'Currency, unit, specification, quantity or charge scope differs':!comparable?'Check validity, minimum quantity and unknown charges':'Compare landed amounts in the stated unit',
   action:'No supplier approval or purchase'};
}
