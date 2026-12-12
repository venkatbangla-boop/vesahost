/* Freight domain: versioned carrier-evidence records, exact rate arithmetic
 * and comparisons. This module neither contacts carriers nor reads storage. */
(function(root){
'use strict';
class FreightQuoteBook{
 static version='vesa-freight-1';
 static moneyFields=Object.freeze(['base','fuel','originCost','destinationCost','surcharge','otherCost']);
 static modes=Object.freeze(['ocean','air','road','rail','courier']);
 static bookingStates=Object.freeze(['requested','confirmed','cancelled']);
 static currencies=Object.freeze(['AED','AUD','BDT','CAD','CHF','CNY','DKK','EUR','GBP','HKD','IDR','INR','JPY','KRW','MXN','MYR','NOK','NZD','PKR','SAR','SEK','SGD','THB','TRY','USD','VND','ZAR','BHD','KWD','OMR','JOD']);
 static id(){return root.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2);}
 static text(value,n=180){return typeof value==='string'&&value.length<=n?value.trim():'';}
 static validDate(value){
  if(typeof value!=='string'||!/^\d{4}-\d\d-\d\d$/.test(value))return false;
  const ms=Date.parse(value+'T00:00:00Z');
  return Number.isFinite(ms)&&new Date(ms).toISOString().slice(0,10)===value;
 }
 static dateNow(date=new Date()){
  return [String(date.getFullYear()).padStart(4,'0'),String(date.getMonth()+1).padStart(2,'0'),String(date.getDate()).padStart(2,'0')].join('-');
 }
 static timeNow(date=new Date()){return this.dateNow(date)+'T'+[date.getHours(),date.getMinutes()].map(x=>String(x).padStart(2,'0')).join(':');}
 static offsetNow(date=new Date()){
  const shift=-date.getTimezoneOffset(),n=Math.abs(shift),pad=x=>String(x).padStart(2,'0');
  return (shift<0?'-':'+')+pad(Math.floor(n/60))+':'+pad(n%60);
 }
 /** Parse an explicit written local time and UTC offset; never guess a carrier time zone. */
 static clock(local,offset){
  const match=/^(\d{4}-\d\d-\d\d)T([01]\d|2[0-3]):([0-5]\d)$/.exec(local);
  return match&&this.validDate(match[1])&&/^[+-](?:(?:0\d|1[0-3]):[0-5]\d|14:00)$/.test(offset)
   ?Date.parse(local+offset):null;
 }
 /** Convert up to three explicitly written decimals into integer milliunits. */
 static money(value){
  if(typeof value!=='string')return null;
  const m=/^(\d{1,9})(?:\.(\d{1,3}))?$/.exec(value);
  return m?BigInt(m[1])*1000n+BigInt((m[2]||'').padEnd(3,'0')):null;
 }
 static scale(currency){return ['JPY','KRW','VND'].includes(currency)?0:['BHD','KWD','OMR','JOD'].includes(currency)?3:2;}
 static decimal(milli,currency){
  const scale=this.scale(currency);
  return (milli/1000n).toString()+(scale?'.'+(milli%1000n).toString().padStart(3,'0').slice(0,scale):'');
 }
 static normalize(v){return String(v).trim().replace(/\s+/g,' ').toLowerCase();}
 static newRecord(title,shipmentRef=''){
  const text=this.text(title,120);
  if(!text)throw Error('invalidTitle');
  return {schema:this.version,id:this.id(),title:text,shipmentRef:this.text(shipmentRef,120),quotes:[],bookings:[],revision:0};
 }
 /** Validate solely the facts entered from the source; zero means explicitly
  * zero, never "missing". A partial quote remains recorded but not ranked. */
 static quote(input){
  const q={id:input.id||this.id()};
  for(const k of ['provider','origin','destination','equipment','rateUnit','scope','source'])q[k]=this.text(input[k]);
  for(const k of ['mode','currency','quotedOn','validUntil','transitDays','cutoffLocal','cutoffOffset'])q[k]=this.text(input[k],30);
  if(input.validityOffset!==undefined){
   if(this.clock(q.validUntil+'T00:00',input.validityOffset)===null)throw Error('invalidDates');
   q.validityOffset=input.validityOffset;
  }
  if(!q.provider||!q.origin||!q.destination||!q.equipment||!q.rateUnit||!q.scope||!q.source||
     !this.modes.includes(q.mode)||!this.currencies.includes(q.currency)||
     this.normalize(q.origin)===this.normalize(q.destination))throw Error('invalidQuote');
  if(!this.validDate(q.quotedOn)||!this.validDate(q.validUntil)||q.validUntil<q.quotedOn||
     !/^\d{1,3}$/.test(q.transitDays))throw Error('invalidDates');
  if(this.clock(q.cutoffLocal,q.cutoffOffset)===null)
   throw Error('invalidDates');
  q.allCharges=input.allCharges===true;
  q.chargeNotes=this.text(input.chargeNotes,240);
  if(!q.chargeNotes)throw Error('invalidAmounts');
  q.charges={};
  const quantum=10n**BigInt(3-this.scale(q.currency));
  for(const key of this.moneyFields){
   const amount=this.money(input[key]??input.charges?.[key]);
   if(amount===null||amount%quantum!==0n)throw Error('invalidAmounts');
   q.charges[key]=this.decimal(amount,q.currency);
  }
  return q;
 }
 static total(q){return this.moneyFields.reduce((n,k)=>n+this.money(q.charges[k]),0n);}
 static groupKey(q){
  return JSON.stringify([q.origin,q.destination,q.mode,q.equipment,q.rateUnit,q.scope,q.currency].map(v=>this.normalize(v)));
 }
 static asOfStatus(q,asOf,instant){
  if(!q.allCharges)return 'partial';
  // Legacy quotes have no evidence of the quotation's own time zone.
  if(!q.validityOffset)return 'zoneMissing';
  const start=this.clock(q.quotedOn+'T00:00',q.validityOffset);
  const end=this.clock(q.validUntil+'T00:00',q.validityOffset);
  if(start===null||end===null||!Number.isFinite(instant))return 'zoneMissing';
  if(instant<start)return 'notYet';
  if(instant>=end+86400000)return 'expired';
  if(instant>=this.clock(q.cutoffLocal,q.cutoffOffset))return 'cutoffPassed';
  return 'eligible';
 }
 /** Quote groups are never mixed, stale quotes are never named cheapest. */
 static compare(record,local,offset){
  const instant=this.clock(local,offset);
  if(instant===null)throw Error('invalidDates');
  const asOf=local.slice(0,10);
  const groups=new Map();
  for(const q of record.quotes){
   const k=this.groupKey(q);
   if(!groups.has(k))groups.set(k,[]);
   groups.get(k).push({quote:q,total:this.total(q),state:this.asOfStatus(q,asOf,instant)});
  }
  return [...groups.values()].map(group=>{
   const eligible=group.filter(x=>x.state==='eligible');
   const low=eligible.length>=2?eligible.reduce((v,x)=>v===null||x.total<v?x.total:v,null):null;
   return {rows:group,eligibleCount:eligible.length,lowest:eligible.filter(x=>x.total===low).map(x=>x.quote.id)};
  });
 }
 /** Pure validation of a local claim about written booking evidence.
  * A document reference does not authorize a network request or booking. */
 static booking(input,record){
  const b={id:input.id||this.id(),quoteId:this.text(input.quoteId,60),state:this.text(input.state,40),
   date:this.text(input.date,12),reference:this.text(input.reference,140),evidence:this.text(input.evidence,180)};
  const q=record.quotes.find(v=>v.id===b.quoteId);
  if(!q||!this.bookingStates.includes(b.state)||!this.validDate(b.date)||!b.reference||!b.evidence||b.date<q.quotedOn)
   throw Error('invalidBooking');
  const prior=record.bookings.filter(x=>x.quoteId===b.quoteId&&this.normalize(x.reference)===this.normalize(b.reference)).at(-1);
  if(prior&&(prior.date>b.date||prior.state==='cancelled'||prior.state===b.state||b.state==='requested'))
   throw Error('invalidBooking');
  return b;
 }
 /** On every save/read/import, rebuild typed data and reject duplicates, bad
  * histories and oversized records; returned state is independent of input. */
 static validate(input){
  if(!input||input.schema!==this.version||!this.text(input.id,60)||!this.text(input.title,120)||
    !Number.isSafeInteger(input.revision)||input.revision<0||!Array.isArray(input.quotes)||input.quotes.length>100||
    !Array.isArray(input.bookings)||input.bookings.length>250)throw Error('invalidCopy');
  const r={schema:this.version,id:input.id,title:this.text(input.title,120),
   shipmentRef:this.text(input.shipmentRef,120),quotes:[],bookings:[],revision:input.revision};
  const ids=new Set();
  for(const q of input.quotes){if(!this.text(q?.id,60)||ids.has(q.id))throw Error('invalidCopy');
   ids.add(q.id);r.quotes.push(this.quote(q));}
  for(const b of input.bookings){if(!this.text(b?.id,60)||ids.has(b.id))throw Error('invalidCopy');
   ids.add(b.id);r.bookings.push(this.booking(b,r));}
  return r;
 }
}
if(typeof module==='object'&&module.exports)module.exports=FreightQuoteBook;
else root.VesaFreightBook=FreightQuoteBook;
})(typeof window==='undefined'?globalThis:window);
