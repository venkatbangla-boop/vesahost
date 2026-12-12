/* Plain Chromium user workflow; synthetic documents never contact a carrier. */
'use strict';
const assert=require('node:assert/strict'),http=require('node:http'),fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),XLSX=require('../../../js/vendor/xlsx.full.min.js');
const root=path.resolve(__dirname,'../../..'),output=path.join(root,'output','playwright');
const mime={'.html':'text/html','.css':'text/css','.js':'text/javascript','.png':'image/png','.svg':'image/svg+xml','.ico':'image/x-icon','.woff2':'font/woff2'};
class FreightBrowserProof{
 async run(){
  const server=http.createServer((req,res)=>{
   let file=path.resolve(root,'.'+new URL(req.url,'http://localhost').pathname);
   if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
   try{if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
    res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'}).end(fs.readFileSync(file));}
   catch{res.writeHead(404).end();}
  });
  await new Promise(r=>server.listen(0,'127.0.0.1',r));const host='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
  const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,acceptDownloads:true,timezoneId:'Asia/Dhaka'});
  await context.addInitScript(()=>localStorage.setItem('vesa.appcentre.session.v1',JSON.stringify({email:'freight-proof@vesa.invalid',name:'Synthetic Freight QA',role:'admin',userKey:'freight-qa',loginAt:'2026-10-01T00:00:00Z',expiresAt:'2099-01-01T00:00:00Z'})));
  const p=await context.newPage(),errors=[],external=[];
  context.on('request',r=>{if(!r.url().startsWith(host)&&!r.url().startsWith('blob:'))external.push(r.url());});
  p.on('pageerror',e=>errors.push(e.message));
  const act=(name,page=p)=>page.locator('#freightMain [data-act="'+name+'"]').first().tap();
  const form=p.locator('#freightDialog form');
  const fill=async data=>{for(const [name,v] of Object.entries(data)){
   const input=form.locator('[name="'+name+'"]');
   const kind=await input.evaluate(el=>el.tagName==='SELECT'?'select':el.type);
   if(kind==='select')await input.selectOption(String(v));else if(kind==='checkbox')await input.setChecked(v);else await input.fill(String(v));
  }};
  const submit=()=>form.locator('[type=submit]').tap();
  const accept=async()=>{await submit();await p.locator('#freightDialog[open]').waitFor({state:'hidden',timeout:5000});};
  const sessionData=(page=p)=>page.evaluate(()=>JSON.parse(localStorage.getItem('vesa.freight-booking.v1.'+encodeURIComponent('freight-proof@vesa.invalid'))||'{"records":[]}'));
  try{
   fs.mkdirSync(output,{recursive:true});
   await p.goto(host+'/apps/',{waitUntil:'domcontentloaded'});
   const link=p.locator('#appCatalogue a[href="/apps/freight-booking/"]');
   await link.waitFor({timeout:8000});await link.tap();
   await p.locator('#freightMain [data-act="create"]').waitFor();
   assert.equal(await p.locator('.vesa-workspace').count(),1);
   assert.equal(await p.locator('[data-vesa-menu]').count(),6);
   assert.match(await p.locator('#freightMain').innerText(),/No carrier contact/);
   await act('create');assert.equal(await p.evaluate(()=>document.activeElement?.name),'title');
   await fill({title:'DEMO Freight Booking Audit',shipmentRef:'DEMO-SHIP-1'});await accept();
   const quote={provider:'DEMO CARRIER A',origin:'Chattogram',destination:'Rotterdam',mode:'ocean',
     equipment:'40HC',rateUnit:'per container',scope:'Port-to-port',currency:'USD',source:'DEMO WRITTEN OFFER A',
     validityOffset:'+06:00',quotedOn:'2026-11-01',validUntil:'2026-12-02',transitDays:'24',cutoffLocal:'2026-12-02T16:00',cutoffOffset:'+06:00',
     base:'1000.10',fuel:'25.32',originCost:'75.14',destinationCost:'0',surcharge:'0.01',otherCost:'0.02',
     chargeNotes:'DEMO: destination charges are explicitly 0',allCharges:true};
   await act('addQuote');assert.equal(await p.evaluate(()=>document.activeElement?.name),'provider');
   await fill({...quote,cutoffOffset:'+19:00'});await submit();
   assert.match(await form.locator('[role=alert]').innerText(),/UTC offset/);
   assert.equal(await form.locator('[name=provider]').inputValue(),quote.provider);
   await fill({cutoffOffset:quote.cutoffOffset});await accept();
   for(const q of [
    {...quote,provider:'DEMO CARRIER B',source:'DEMO WRITTEN OFFER B',base:'1050.10'},
    {...quote,provider:'DEMO EURO CARRIER',source:'DEMO WRITTEN EUR OFFER',currency:'EUR',base:'1'},
    {...quote,provider:'DEMO EXPIRED OFFER',source:'DEMO WRITTEN OLD OFFER',validUntil:'2026-12-01',base:'1'}
   ]){await act('addQuote');await fill(q);await accept();}
   const compare=p.locator('form[data-form=compare]');
   const evaluateAt=async (at,offset)=>{await compare.locator('[name=asOf]').fill(at);await compare.locator('[name=offset]').fill(offset);await compare.locator('[type=submit]').tap();};
   await evaluateAt('2026-12-02T09:59','+00:00');
   assert.equal(await p.locator('.fb-compare-group').count(),2);
   assert.equal(await p.locator('[data-lowest]').count(),1);
   const a=p.locator('.fb-quote').filter({has:p.getByRole('heading',{name:'DEMO CARRIER A',exact:true})});
   assert.match(await a.innerText(),/1100\.59 USD/);
   assert.equal(await a.getAttribute('data-compare-state'),'eligible');
   assert.equal(await p.locator('[data-compare-state=expired]').count(),1);
   const id=await a.getAttribute('data-quote-id');
   await evaluateAt('2026-12-02T10:00','+00:00');
   assert.equal(await a.getAttribute('data-compare-state'),'cutoffPassed');
   assert.equal(await p.locator('[data-lowest]').count(),0);
   await evaluateAt('2026-12-02T09:59','+00:00');
   await act('addBooking');
   await fill({quoteId:id,state:'confirmed',date:'2026-11-30',reference:'DEMO BOOKING 17',evidence:'DEMO CARRIER CONFIRMATION DOCUMENT'});await accept();
   await act('save');
   const saved=await sessionData();assert.equal(saved.records[0].quotes.length,4);assert.equal(saved.records[0].bookings[0].state,'confirmed');
   await p.reload({waitUntil:'domcontentloaded'});await act('open');
   assert.deepEqual((await sessionData()).records,saved.records);
   await evaluateAt('2026-12-02T09:59','+00:00');
   await act('report');
   assert.match(await p.locator('.fb-report').innerText(),/DEMO CARRIER CONFIRMATION DOCUMENT/);
   const download=p.waitForEvent('download');await act('excel');const file=await (await download).path();
   const wb=XLSX.read(fs.readFileSync(file),{type:'buffer'});
   assert.deepEqual(wb.SheetNames,['Freight Summary','Freight Quotes','Booking Evidence']);
   assert.equal(wb.Sheets['Freight Quotes'].O2.t,'n');assert.equal(wb.Sheets['Freight Quotes'].O2.v,1100.59);
   assert.equal(wb.Sheets['Booking Evidence'].F2.v,'DEMO BOOKING 17');
   await p.evaluate(()=>{window.print=()=>window.fbPrintProof=!!document.querySelector('.fb-report');});
   await act('print');assert.equal(await p.evaluate(()=>window.fbPrintProof),true);
   await p.pdf({path:path.join(output,'freight-booking-proof.pdf'),preferCSSPageSize:true,printBackground:true});
   const names={bn:'মালবাহী দর',hi:'मालभाड़ा दर',ta:'சரக்குக் கட்டணம்',es:'cotizaciones'};
   if(await p.locator('[data-vesa-mobile-menu]').isVisible())await p.locator('[data-vesa-mobile-menu]').tap();
   await p.locator('[data-vesa-user]').tap();
   const settings=p.locator('[data-vesa-settings][open]');
   const language=settings.locator('[data-pref-language]');
   for(const [lang,name] of Object.entries(names)){
    await language.selectOption(lang);
    assert((await p.locator('.fb-report h1').innerText()).includes(name));
    assert((await p.locator('.fb-report').innerText()).includes('DEMO BOOKING 17'));
   }
   await language.selectOption('en');await settings.locator('footer button').tap();
   assert.deepEqual((await sessionData()).records,saved.records);
   for(const width of [320,360,390,768,1024,1280,1440]){
    await p.setViewportSize({width,height:850});
    assert((await p.evaluate(()=>document.documentElement.scrollWidth))<=width+1,'Overflow at '+width);
   }
   await act('home');const other=await context.newPage();await other.goto(host+'/apps/freight-booking/');
   await act('open');await act('open',other);await act('save',other);await act('save');
   assert.match(await p.locator('#freightMain [role=alert]').innerText(),/newer saved revision/);
   assert.equal((await sessionData()).records[0].revision,2);
   const backup=p.waitForEvent('download');await act('copy');const copy=await( await backup).path();
   await act('home');await p.locator('#freightCopyInput').setInputFiles({name:'bad.vesafreight',mimeType:'application/json',buffer:Buffer.from('{"format":"no"}')});
   await p.locator('#freightMain [role=alert]').waitFor();
   assert.equal((await sessionData()).records.length,1);
   await p.locator('#freightCopyInput').setInputFiles(copy);
   await p.getByText('Valid copy saved as a separate record.').waitFor();
   assert.equal((await sessionData()).records.length,2);
   assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
   console.log('FREIGHT CHROMIUM PASS: live forms, mobile widths, actual print/PDF, typed XLSX, cutoff and currency gates, save/reopen, independent backup, stale revision and five rendered locales.');
  }finally{await browser.close();await new Promise(r=>server.close(r));}
 }
}
new FreightBrowserProof().run().catch(e=>{console.error(e);process.exitCode=1});
