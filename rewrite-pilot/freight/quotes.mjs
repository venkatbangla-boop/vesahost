const basis=['lane','mode','equipment','currency','rateUnit','chargeScope'];
const bookingScope=['poRevision','shipmentId','quoteId','quoteRevision'];
const equal=(a,b,keys)=>keys.every(k=>typeof a?.[k]==='string'&&a[k].trim()&&a[k]===b?.[k]);
function instant(value){
 const millis=Date.parse(value);
 if(typeof value!=='string'||!/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(Z|[+-]\d{2}:\d{2})$/.test(value)||!Number.isFinite(millis))throw new TypeError('Enter a date and time with its time zone.');
 return millis;
}
export function reviewQuotes({quotes,asOf,shipment,evidence=null}){
 if(shipment?.practice!==true||!shipment.poRevision||!shipment.shipmentId||!Array.isArray(quotes)||quotes.length<2)throw new TypeError('Open at least two practice quotes for the shipment.');
 const now=instant(asOf),seen=new Set();
 const rows=quotes.map(quote=>{
  if(!equal(quote,quote,basis)||!quote.id||!quote.revision||seen.has(quote.id))throw new TypeError('Check all quote comparison fields.');
  seen.add(quote.id);
  if(quote.amountCents!==null&&(!Number.isSafeInteger(quote.amountCents)||quote.amountCents<0))throw new TypeError('Enter a known quoted total or leave it unknown.');
  const expiry=instant(quote.validThrough);
  const scope={quoteId:quote.id,quoteRevision:quote.revision,poRevision:shipment.poRevision,shipmentId:shipment.shipmentId};
  const expired=now>expiry;
  const seenEvidence=evidence&&equal(scope,evidence,bookingScope)&&typeof evidence.source==='string'&&evidence.source.trim()&&instant(evidence.recordedAt)<=now;
  const booking=expired?'No current rate':seenEvidence?'Written practice evidence recorded':'Written evidence pending';
  return {id:quote.id,currency:quote.currency,amountCents:quote.amountCents,validThrough:quote.validThrough,
   status:expired?'Expired':quote.amountCents===null?'Charges unknown':'Valid in practice',booking,booked:false};
 });
 const comparable=quotes.every(q=>equal(q,quotes[0],basis))&&rows.every(r=>r.status==='Valid in practice');
 const differences=comparable?rows.map(row=>({id:row.id,extraCents:row.amountCents-Math.min(...rows.map(item=>item.amountCents))})):null;
 return {state:comparable?'Comparable on listed basis':'Review basis, charges or validity',rows,differences,execution:'No carrier booking submitted'};
}
