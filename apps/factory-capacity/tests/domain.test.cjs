/** Capacity invariants independent of browser/storage; use only synthetic records. */
'use strict';
const assert=require('node:assert/strict');
const {test}=require('node:test');
const {execFileSync}=require('node:child_process');
const Ledger=require('../src/domain/capacity-ledger.js');
const Copy=require('../src/i18n/capacity-copy.js');
const factory='SYNTHETIC CAPACITY FACTORY',start='2026-11-30';
const base={factory,start,capacity:50000,evidenceDate:'2025-01-01',source:'SYN-CAP-50K',confirmed:true};
const book=(state,po,quantity,status,f=factory,s=start)=>Ledger.setBooking(state,{factory:f,start:s,po,quantity,status},'2026-11-30');

test('reviewed 50k, booked 35k, new 20k stops with exact 5k short; original snapshot unchanged',()=>{
 const state=book(Ledger.setEvidence(Ledger.blank(),base),'SYN-35K',35000,'booked');
 assert.throws(()=>book(state,'SYN-20K',20000,'booked'),e=>e.message==='shortError'&&e.amount===5000);
 assert.deepEqual(Ledger.summarize(state.weeks[0]),{booked:35000,held:0,remaining:15000,shortage:0});
 assert.equal(state.weeks[0].bookings.length,1);
});
test('holds can expose tentative shortages, cancellation restores capacity, and promotion does not double count',()=>{
 let state=book(Ledger.setEvidence(Ledger.blank(),base),'SYN-35K',35000,'booked');
 state=book(state,'SYN-20K',20000,'held');
 assert.deepEqual(Ledger.summarize(state.weeks[0]),{booked:35000,held:20000,remaining:-5000,shortage:5000});
 state=book(state,'SYN-35K',0,'cancelled');
 state=book(state,'SYN-20K',20000,'booked');
 assert.deepEqual(Ledger.summarize(state.weeks[0]),{booked:20000,held:0,remaining:30000,shortage:0});
 assert.equal(state.weeks[0].bookings.find(row=>row.status==='cancelled').quantity,35000);
});
test('unknown is not numeric zero; only explicitly reviewed dated source can confirm',()=>{
 let state=Ledger.setEvidence(Ledger.blank(),{...base,confirmed:false});
 state=book(state,'SYN-100',100,'held');
 assert.equal(Ledger.summarize(state.weeks[0]).remaining,null);
 assert.throws(()=>book(state,'SYN-100',100,'booked'),/unknownError/);
 assert.throws(()=>Ledger.setEvidence(state,{...base,source:''}),/evidenceError/);
 assert.throws(()=>Ledger.setEvidence(state,{...base,evidenceDate:'2099-01-01'}),/evidenceError/);
 assert.throws(()=>Ledger.setEvidence(state,{...base,start:'2026-12-01'}),/weekError/);
 assert.throws(()=>Ledger.setEvidence(state,{...base,evidenceDate:'2025-02-29'}),/evidenceError/);
});
test('capacity reductions retain booked facts; separate factory and week balances do not mix',()=>{
 let state=book(Ledger.setEvidence(Ledger.blank(),base),'SYN-35K',35000,'booked');
 state=Ledger.setEvidence(state,{...base,capacity:30000});
 state=Ledger.setEvidence(state,{...base,factory:'SYNTHETIC OTHER FACTORY',capacity:888});
 state=Ledger.setEvidence(state,{...base,start:'2026-12-07',capacity:999});
 assert.equal(Ledger.summarize(state.weeks[0]).shortage,5000);
 assert.equal(Ledger.summarize(state.weeks[1]).remaining,888);
 assert.equal(Ledger.summarize(state.weeks[2]).remaining,999);
 assert.equal(state.weeks[0].bookings[0].status,'booked');
});
test('portable state rejects duplicate weeks, invalid numbers, fake states, missing source and duplicate PO',()=>{
 const state=book(Ledger.setEvidence(Ledger.blank(),base),'SYN-35K',35000,'booked');
 const copy=()=>structuredClone(state);
 for(const corrupt of [
  s=>s.weeks.push({...s.weeks[0],factory:'  synthetic  capacity factory  '}),
  s=>s.weeks[0].bookings[0].quantity=1.2,
  s=>s.weeks[0].bookings[0].status='sent',
  s=>s.weeks[0].source='',
  s=>s.weeks[0].bookings.push({...s.weeks[0].bookings[0],po:'syn-35k'})
 ]) {const s=copy();corrupt(s);assert.throws(()=>Ledger.validate(s),/badCopy/);}
});
test('Bangladesh calendar at UTC previous-day boundary uses local today and Monday',()=>{
 const path=require.resolve('../src/domain/capacity-ledger.js');
 const actual=execFileSync(process.execPath,['-e',
  `const d=new Date('2026-11-29T18:30:00Z'),L=require(${JSON.stringify(path)}); process.stdout.write(L.localDate(d)+' '+L.weekStart(d));`
 ],{env:{...process.env,TZ:'Asia/Dhaka'},encoding:'utf-8'});
 assert.equal(actual,'2026-11-30 2026-11-30');
});
test('every app-authored string has five nonempty locales and identical placeholders',()=>{
 assert.deepEqual(Copy.languages,['en','bn','hi','ta','es']);
 for(const [key,forms] of Object.entries(Copy.strings)) {
  assert.equal(forms.length,5,key);
  assert(forms.every(x=>x.trim()),key);
  assert(forms.every(x=>x.includes('{n}')===forms[0].includes('{n}')),key);
 }
});
