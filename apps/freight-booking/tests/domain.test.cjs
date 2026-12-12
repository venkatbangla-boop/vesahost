/* Freight pure domain: synthetic written quotes and status history only. */
'use strict';
const assert=require('node:assert/strict');
const E=require('../src/domain/quote-book.js');
const C=require('../src/i18n.js');
const r=E.newRecord('Synthetic Dhaka shipping lane','DEMO-SHIP-1');
const fixture={provider:'DEMO CARRIER',origin:'Ctg Port',destination:'Rotterdam',mode:'ocean',
 equipment:'40HC',rateUnit:'per container',scope:'Port-to-port',currency:'USD',source:'DEMO WRITTEN OFFER',
 validityOffset:'+06:00',quotedOn:'2026-11-01',validUntil:'2026-12-02',transitDays:'24',cutoffLocal:'2026-12-02T16:00',cutoffOffset:'+06:00',
 base:'1000.10',fuel:'25.32',originCost:'75.14',destinationCost:'0',surcharge:'0.01',otherCost:'0.02',
 chargeNotes:'DEMO: destination charges are explicitly 0',allCharges:true};
const a=E.quote({...fixture,id:'Q-A'}), b=E.quote({...fixture,id:'Q-B',base:'1050.10'});
r.quotes.push(a,b,E.quote({...fixture,id:'Q-C',base:'1',currency:'EUR'}),E.quote({...fixture,id:'Q-D',base:'20',allCharges:false}),
 E.quote({...fixture,id:'Q-E',base:'2',rateUnit:'per kg'}),E.quote({...fixture,id:'Q-F',base:'3',validUntil:'2026-12-01'}));
assert.equal(E.decimal(E.total(a),'USD'),'1100.59');
const groups=E.compare(r,'2026-12-02T09:59','+00:00');
assert.equal(groups.length,3);assert.deepEqual(groups[0].lowest,['Q-A']);assert.equal(groups[0].eligibleCount,2);
assert.equal(groups[0].rows.at(-1).state,'expired');
assert.equal(groups[0].rows[2].state,'partial');
assert.equal(E.compare(r,'2026-12-02T10:00','+00:00')[0].rows[0].state,'cutoffPassed');
assert.equal(E.compare(r,'2026-12-02T04:00','-06:00')[0].rows[0].state,'cutoffPassed');
assert.equal(E.compare(r,'2026-12-02T10:00','+00:00')[0].lowest.length,0);
assert.throws(()=>E.compare(r,'2026-12-02T10:00','+14:01'),/invalidDates/);
assert.throws(()=>E.quote({...fixture,base:'1000.123'}),/invalidAmounts/);
assert.throws(()=>E.quote({...fixture,base:' '}),/invalidAmounts/);
assert.throws(()=>E.quote({...fixture,rateUnit:''}),/invalidQuote/);
assert.throws(()=>E.quote({...fixture,validUntil:'2026-02-30'}),/invalidDates/);
assert.equal(E.decimal(E.total(E.quote({...fixture,currency:'KWD',fuel:'4.701'})),'KWD'),'1079.971');
assert.throws(()=>E.quote({...fixture,currency:'JPY'}),/invalidAmounts/);
assert.throws(()=>E.booking({quoteId:a.id,state:'confirmed',date:'2026-11-30',reference:'DEMO-1'},r),/invalidBooking/);
const booking={quoteId:a.id,date:'2026-11-30',reference:'DEMO-1',evidence:'DEMO WRITTEN CONFIRMATION',state:'confirmed'};
r.bookings.push(E.booking(booking,r));
assert.throws(()=>E.booking(booking,r),/invalidBooking/);
r.bookings.push(E.booking({...booking,date:'2026-12-01',state:'cancelled'},r));
assert.throws(()=>E.booking({...booking,date:'2026-12-02'},r),/invalidBooking/);
assert.deepEqual(E.validate(r),r);
assert.throws(()=>E.validate({...r,quotes:[...r.quotes,a]}),/invalidCopy/);
for(const lang of C.languages)for(const key of C.keys)assert.notEqual(C.get(key,lang),key,lang+': '+key);
console.log('FREIGHT DOMAIN PASS: precise multi-currency isolation, matching units, exact cutoff, evidence history and five-copy coverage.');
