'use strict';
// Synthetic fixtures only. Run with node --test tests/vesa-december-review.cjs
const test=require('node:test'), assert=require('node:assert/strict');
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const page=app=>fs.readFileSync(path.join(__dirname,'../apps',app,'index.html'),'utf8');
function inline(app){
 const ctx={module:{exports:{}},Date,Math,JSON};ctx.globalThis=ctx;
 vm.runInNewContext(page(app).match(/<script>\s*(\(function\(global\)[\s\S]*?)<\/script>/)[1],ctx);
 return ctx.module.exports;
}
test('LC settlement and verification both gate the register and the spreadsheet',()=>{
 const {LCPolicyEngine:E,LCReport:R}=inline('lc-payment'),p=E.sample();
 p.obligations[0].term.days=0;
 for(const [date,open,rows] of [['2026-10-12','5000.00',1],['2026-10-16','3800.00',2]]){
  const calc=E.calculate(p,date);
  assert.equal(calc.maturities[0].open,open);
  assert.equal(R.sheets(p,calc)['Settlement Ledger'].length,rows);
 }
 p.settlements[0].verifiedOn='2026-10-17';
 assert.equal(E.calculate(p,'2026-10-16').maturities[0].open,'5000.00');
 assert.equal(E.calculate(p,'2026-10-17').maturities[0].open,'3800.00');
});
test('A PO total of 60 and USD 150 cannot offset size errors or missing sources',()=>{
 const {PurchaseOrderEngine:E}=inline('purchase-order'),p=E.demo();
 p.header.declaredAmount='150.00';
 p.lines.forEach(x=>Object.assign(x,{quantity:30,sourceQuantity:30,unitFob:'2.5000'}));
 assert.equal(E.validate(p).controlReconciled,true);
 p.lines[0].quantity=35;p.lines[1].quantity=25;
 const check=E.validate(p);
 assert.equal(check.quantity,60);assert.equal(check.controlReconciled,false);
 assert.deepEqual(Array.from(check.sizeAudit,x=>x.delta),[5,-5]);
 for(const line of p.lines)delete line.sourceQuantity;
 assert.equal(E.validate(p).controlReconciled,false);
});
test('Claims preserve draft credit, defer cash and keep the original unchanged',()=>{
 for(const file of ['domain/claim-register','domain/exposure-ledger','domain/settlement-history',
   'domain/reviewed-reference','reports/report-model','application/workspace-controller'])
  require('../apps/claims-disputes/src/'+file+'.js');
 const p=VesaClaimsWorkspace.prototype.practiceExample.call({E:VesaClaimRegister});
 Object.assign(p.settlements[0],{amount:'30.00',recordedDate:'2026-10-18',reviewDate:'2026-10-18'});
 Object.assign(p.settlements[1],{recordedDate:'2026-10-19',reviewDate:'2026-10-19',receiptReviewDate:'2026-10-19'});
 const snapshot=JSON.stringify(p);
 for(const [date,balance] of [['2026-10-18','80.00'],['2026-10-19','50.00']]){
  const report=Object.values(VesaClaimsReportModel.rows(p,date)).flat();
  assert.equal(VesaClaimSettlementHistory.reconcile(p,date).byAgreement[0].outstandingAgainstDocumentedAgreement,balance);
  assert(report.some(row=>row.includes(balance)));
  if(date.endsWith('18'))assert(!report.some(row=>row.includes('50.00')));
 }
 assert.equal(JSON.stringify(p),snapshot);
});
test('Sampling approval requires receipt and dated evidence, including in reports',()=>{
 const E=require('../apps/sampling-approval/src/domain/sampling-engine.js');
 require('../apps/sampling-approval/src/reports/report-model.js');
 const p=E.demo(),earlier=E.summarize(p,'2026-10-14');
 assert.equal(earlier.buyerApproved,0);
 const decision=p.decisions.at(-1);
 assert(!JSON.stringify(VesaSamplingReports.rows(p,earlier)).includes(decision.evidence));
 assert.equal(E.summarize(p,'2026-10-15').buyerApproved,1);
 decision.knownOn='2026-10-17';
 assert.equal(E.summarize(p,'2026-10-15').buyerApproved,0);
 decision.date='2026-09-01';
 assert.equal(E.validate(p).ok,false);
});
test('Quote validity has one instant across clocks and an inclusive final day',()=>{
 const F=require('../apps/freight-booking/src/domain/quote-book.js');
 const q={allCharges:true,quotedOn:'2026-11-15',validUntil:'2026-12-02',cutoffLocal:'2026-12-05T12:00',cutoffOffset:'+06:00'};
 const status=(local,offset)=>F.asOfStatus(q,local.slice(0,10),F.clock(local,offset));
 assert.equal(status('2026-12-02T18:30','+00:00'),'zoneMissing');
 q.validityOffset='+06:00';
 assert.equal(status('2026-12-02T17:59','+00:00'),'eligible');
 assert.equal(status('2026-12-02T18:00','+00:00'),'expired');
 assert.equal(status('2026-12-02T18:30','+00:00'),'expired');
 assert.equal(status('2026-12-03T00:30','+06:00'),'expired');
});
test('Production distinguishes unmatched transfers from real quantity differences',()=>{
 require('../apps/production-tracker/src/domain/stage-flow.js');
 require('../apps/production-tracker/src/domain/wip-balance.js');
 const L=require('../apps/production-tracker/src/domain/daily-output-ledger.js');
 const base={lot:'A',unit:'pcs',status:'locally-reviewed'};
 const out={...base,stage:'cutting',verifiedOut:15,outRef:'DOC'};
 const input={...base,stage:'sewing',verifiedIn:20,handoffRef:'DOC'};
 const [pair]=L.transfers([out,input]);
 assert.equal(pair.delta,5);assert.equal(pair.status,'HOLD');
 assert(L.transfers([out,{...input,lot:'B'}]).every(row=>row.delta===null));
 assert(L.transfers([out,{...input,handoffRef:'OTHER'}]).every(row=>row.delta===null));
});
test('Capacity conflicts are isolated by site, category, units and date',()=>{
 require('../apps/factory-vendor/src/application/workspace-controller.js');
 const row={siteId:'A',unit:'pcs',category:'tee',asOfDate:'2026-10-12',declaredMonthlyCapacity:80000};
 const check=extra=>VesaFactoryVendorWorkspace.prototype.capacityConflicts.call({e:String},
  {sites:[{id:'A',siteName:'A'}],capabilities:[row,{...row,declaredMonthlyCapacity:100000,...extra}]});
 assert.match(check({}),/HOLD/);assert.equal(check({siteId:'B'}),'');assert.equal(check({unit:'kg'}),'');
});
test('Chess replays legal moves and rejects impossible moves or a substituted final FEN',()=>{
 const s=page('chess-360');
 const replay=vm.runInNewContext(s.slice(s.indexOf('  const FILES = ['),s.indexOf('  const engine = new ChessEngine();'))+
  s.slice(s.indexOf('  function replaySavedGame('),s.indexOf('  function loadGameFromVaultById('))+';replaySavedGame');
 const fen='rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq e6 0 2';
 const game={fen,uciHistory:['e2e4','e7e5'],moveCount:2};
 assert.equal(replay(game)?.toFen(),fen);
 assert.equal(replay({...game,fen:fen.replace('e6','-')}),null);
 assert.equal(replay({...game,uciHistory:['e2e5','e7e5']}),null);
});
test('Shipment ETD never substitutes for gate-in or evidenced departure',()=>{
 const E=require('../apps/shipment-documentation/src/domain/shipment-engine.js');
 const R=require('../apps/shipment-documentation/src/reports/report-model.js');
 const p=E.demo();
 Object.assign(p.transport,{etd:'2026-10-17',dateBasis:'calendar',dateSource:'PLAN',actor:'QA',
  gateInDate:'2026-10-16',gateInSource:'GATE',departureDate:'2026-10-18'});
 assert.equal(E.analyze(p).ok,false);
 p.transport.departureSource='CARRIER-18';
 const early=E.analyze(p,'2026-10-17'),later=E.analyze(p,'2026-10-18');
 assert.equal(early.ok,true);assert.equal(early.gateIn.date,'2026-10-16');assert.equal(early.departure,null);
 assert(!JSON.stringify(R.sheets(p,early)).includes('CARRIER-18'));
 assert(JSON.stringify(R.sheets(p,later)).includes('CARRIER-18'));
 assert.match(later.release,/DRAFT/);
});
