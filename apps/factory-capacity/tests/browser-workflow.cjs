/**
 * End-to-end capacity proof from Login/App Centre to browser-local entries,
 * fail-closed corrections, XLSX readback, exact print PDF, and copy restore.
 * Inputs and emitted evidence are synthetic; no production or physical device.
 */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const os=require('node:os');
const {execFileSync}=require('node:child_process');
const {chromium}=require(process.env.PLAYWRIGHT_NODE_MODULE||'playwright');
const root=path.resolve(__dirname,'../../..');
const out=process.env.CAPACITY_OUTPUT_DIR||fs.mkdtempSync(path.join(os.tmpdir(),'capacity-e2e-'));
const app='/apps/factory-capacity/';
const MIME={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.gif':'image/gif','.svg':'image/svg+xml','.webmanifest':'application/manifest+json'};
class CapacityBrowserProof {
 async run(){
  fs.mkdirSync(out,{recursive:true});
  const server=http.createServer((req,res)=>{
   try {
    const url=new URL(req.url,'http://127.0.0.1');
    let file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
    if(file!==root&&!file.startsWith(root+path.sep))return res.writeHead(403).end();
    if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
    res.writeHead(200,{'content-type':MIME[path.extname(file)]||'application/octet-stream','cache-control':'no-store'}).end(fs.readFileSync(file));
   }catch{return res.writeHead(404).end();}
  });
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  this.host='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
  try{await this.journey(browser);} finally {await browser.close();server.close();}
 }
 scoped(page, action) {return page.locator('#capacityMain [data-action="'+action+'"]');}
 dialog(page) {return page.locator('#capacityDialog');}
 async form(page, fields){
  const modal=this.dialog(page);
  for(const [name,value] of Object.entries(fields)){
   const el=modal.locator('[name="'+name+'"]');
   if (name==='confirmed') {await el.setChecked(value);continue;}
   if (name==='status') {await el.selectOption(value);continue;}
   await el.fill(String(value));
  }
  await modal.locator('[type=submit]').click();
 }
 async closed(page){await this.dialog(page).waitFor({state:'hidden'});}
 async ready(page){await this.scoped(page,'add-week').waitFor();}
 async login(page){
  await page.goto(this.host+'/login/');
  await page.locator('#loginSubmit').click();
  await page.waitForURL('**/apps/');
  const route=page.locator('#appCatalogue a[href="'+app+'"]');
  await route.waitFor();
  assert.equal(await route.count(),1);
  await route.click();
  await page.waitForURL('**'+app);
  await this.ready(page);
 }
 async metric(page,key,value){assert.equal(await page.locator('[data-metric="'+key+'"]').innerText(),value,key);}
 async download(page,trigger,name){
  const promise=page.waitForEvent('download');await trigger();
  const result=await promise,dest=path.join(out,name||result.suggestedFilename());
  await result.saveAs(dest);
  assert(fs.statSync(dest).size>50);
  return dest;
 }
 async menu(page,name){
  const mobile=page.locator('[data-vesa-mobile-menu]');
  if(await mobile.isVisible()&&!await page.locator('[data-vesa-menu="'+name+'"]').isVisible())await mobile.click();
  await page.locator('[data-vesa-menu="'+name+'"]').click();
  await this.dialog(page).waitFor({state:'visible'});
 }
 async journey(browser){
  const context=await browser.newContext({acceptDownloads:true,hasTouch:true,timezoneId:'Asia/Dhaka',viewport:{width:390,height:860}});
  const page=await context.newPage();
  const exceptions=[], external=[];
  page.on('pageerror',error=>exceptions.push(error.message));
  page.on('request',request=>{if(!request.url().startsWith(this.host)&&!request.url().startsWith('data:'))external.push(request.url());});
  await context.addInitScript(()=>{window.print=()=>{window.__capacityPrintCalled=(window.__capacityPrintCalled||0)+1;};});
  await page.goto(this.host+app);
  await page.waitForURL('**/login/**');
  await this.login(page);
  assert.equal(await page.locator('header.vesa-workspace').count(),1);
  assert.equal(await page.locator('.app-user-bar').count(),0);
  assert.deepEqual(await page.locator('[data-vesa-menu]').evaluateAll(els=>els.map(el=>el.dataset.vesaMenu)),['Home','File','Edit','View','Tools','Help']);
  await this.scoped(page,'add-week').click();
  const onlyDialog=this.dialog(page);
  assert.equal(await onlyDialog.locator('input[name=factory]').evaluate(el=>document.activeElement===el),true);
  const unknown={factory:'SYNTHETIC UNKNOWN FACTORY',start:'2026-11-30'};
  await this.form(page,{...unknown,start:'2026-12-01'});
  await onlyDialog.locator('[role=alert]').waitFor();
  assert.match(await onlyDialog.locator('[role=alert]').innerText(),/Choose a Monday/);
  await this.form(page,{start:unknown.start});
  await this.closed(page);
  await this.metric(page,'available','Unconfirmed');
  await this.scoped(page,'add-booking').click();
  await this.form(page,{po:'SYN-UNKNOWN-PO',quantity:120,status:'booked'});
  await onlyDialog.locator('[role=alert]').waitFor();
  assert.match(await onlyDialog.locator('[role=alert]').innerText(),/capacity evidence is not reviewed/);
  await this.form(page,{status:'held'});await this.closed(page);
  await this.metric(page,'held','120');
  await this.scoped(page,'add-week').click();
  const evidence={factory:'SYNTHETIC CAPACITY FACTORY',start:'2026-11-30',capacity:50000,evidenceDate:'2026-01-03',source:'SYNTHETIC-CAPACITY-50K',confirmed:true};
  await this.form(page,evidence);await this.closed(page);
  await this.metric(page,'available','50,000');
  await this.scoped(page,'add-booking').click();
  await this.form(page,{po:'SYN-PO-35K',quantity:35000,status:'booked'});await this.closed(page);
  await this.metric(page,'available','15,000');
  await this.scoped(page,'add-booking').click();
  await this.form(page,{po:'SYN-PO-20K',quantity:20000,status:'booked'});
  await onlyDialog.locator('[role=alert]').waitFor();
  assert.match(await onlyDialog.locator('[role=alert]').innerText(),/5,000 pieces short/);
  await this.metric(page,'booked','35,000');
  await this.form(page,{status:'held'});await this.closed(page);
  await this.metric(page,'held','20,000');await this.metric(page,'shortage','5,000');
  await page.reload();await this.ready(page);
  await this.metric(page,'booked','35,000');await this.metric(page,'shortage','5,000');
  await this.scoped(page,'report').click();
  assert.match(await page.locator('#capacityReport').innerText(),/SYN-PO-35K[\s\S]+35,000[\s\S]+SYN-PO-20K[\s\S]+20,000/);
  const workbook=await this.download(page,()=>this.scoped(page,'export').click());
  const excel=require(path.join(root,'js/vendor/xlsx.full.min.js'));
  const book=excel.read(fs.readFileSync(workbook));
  assert.deepEqual(book.SheetNames,['Capacity','Bookings']);
  const capacity=Object.fromEntries(excel.utils.sheet_to_json(book.Sheets.Capacity,{header:1}).slice(2));
  assert.deepEqual([capacity.Booked,capacity.Held,capacity.Available,capacity.Shortage],[35000,20000,0,5000]);
  const rows=excel.utils.sheet_to_json(book.Sheets.Bookings,{header:1});
  assert.deepEqual(rows.slice(1).map(r=>r.slice(0,3)),[['SYN-PO-35K',35000,'Booked'],['SYN-PO-20K',20000,'Held']]);
  await this.scoped(page,'print').click();
  assert.equal(await page.evaluate(()=>window.__capacityPrintCalled),1);
  const pdf=path.join(out,'factory-capacity-shortage.pdf');
  await page.pdf({path:pdf,preferCSSPageSize:true,printBackground:true});
  const report=execFileSync('pdftotext',['-layout',pdf,'-'],{encoding:'utf8'});
  for (const expected of [/SYNTHETIC CAPACITY FACTORY/,/SYNTHETIC-CAPACITY-50K/,/50,000/,/5,000/,/SYN-PO-35K\s+35,000\s+Booked/,/SYN-PO-20K\s+20,000\s+Held/,/Not a factory acceptance/]) assert.match(report,expected);
  await this.scoped(page,'cancel-booking').nth(1).click();
  await onlyDialog.locator('[type=submit]').click();await this.closed(page);
  await this.metric(page,'available','15,000');await this.metric(page,'shortage','0');
  assert.match(await page.locator('[data-booking-status=cancelled]').innerText(),/Cancelled/);
  await this.menu(page,'File');
  const copy=await this.download(page,()=>onlyDialog.locator('[data-action=download]').click());
  const latest=JSON.parse(fs.readFileSync(copy,'utf8'));
  assert.equal(latest.weeks.length,2);
  // Simultaneous tabs both initially see 15k free: only one booking may win.
  const tab2=await context.newPage();await tab2.goto(this.host+app);await this.ready(tab2);
  for(const tab of [page,tab2])await this.scoped(tab,'add-booking').click();
  await Promise.all([this.form(page,{po:'SYN-RACE-1',quantity:15000,status:'booked'}),this.form(tab2,{po:'SYN-RACE-2',quantity:15000,status:'booked'})]);
  await page.waitForTimeout(200);
  const open=await Promise.all([page,tab2].map(tab=>this.dialog(tab).isVisible()));
  assert.equal(open.filter(Boolean).length,1);
  await (open[0]?onlyDialog:this.dialog(tab2)).locator('[role=alert]').waitFor();
  await tab2.close();
  if(open[0])await page.keyboard.press('Escape');
  await page.reload();await this.ready(page);await this.metric(page,'booked','50,000');
  // Saved copy opens in a separate browser context; duplicate copy never overwrites.
  const second=await browser.newContext({acceptDownloads:true});
  const restored=await second.newPage();await this.login(restored);
  await restored.locator('#capacityCopyFile').setInputFiles(copy);
  await restored.locator('#capNotice').waitFor();
  assert.match(await restored.locator('#capNotice').innerText(),/factory weeks have been added/);
  await this.metric(restored,'booked','35,000');
  await restored.locator('#capacityCopyFile').setInputFiles(copy);
  await restored.getByText('Nothing was overwritten.',{exact:false}).waitFor();
  await this.metric(restored,'booked','35,000');
  const headings={en:'Factory Capacity Booking 360',bn:'কারখানার উৎপাদন সক্ষমতা বুকিং ৩৬০',hi:'फ़ैक्टरी क्षमता बुकिंग 360',ta:'தொழிற்சாலை உற்பத்தித் திறன் முன்பதிவு 360',es:'Reserva de capacidad de fábrica 360'};
  for(const [language,text] of Object.entries(headings)){
   await page.evaluate(value=>window.VesaPrefs.setLanguage(value),language);
   assert.equal(await page.locator('#capacityMain h1').innerText(),text);
   assert.equal(await page.locator('.vesa-workspace__app-label').innerText(),text);
   assert(await page.getByText('SYNTHETIC-CAPACITY-50K',{exact:false}).first().isVisible());
   for(const width of [320,360,390,768,1024,1280,1440]) {
    await page.setViewportSize({width,height:860});
    assert(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1),language+' '+width+' no page overflow');
   }
  }
  await page.evaluate(()=>window.VesaPrefs.setLanguage('en'));
  for(const width of [320,390,768,1440]){
   await page.setViewportSize({width,height:860});
   await page.screenshot({path:path.join(out,'capacity-'+width+'.png'),fullPage:true});
  }
  const info=execFileSync('pdfinfo',[pdf],{encoding:'utf8'});
  assert.match(info,/Pages:\s+1/);
  await page.setViewportSize({width:320,height:860});
  await this.scoped(page,'add-booking').click();
  assert(await page.evaluate(()=>document.querySelector('#capacityDialog').getBoundingClientRect().width<=320));
  await page.keyboard.press('Escape');await this.closed(page);
  assert.equal(await this.scoped(page,'add-booking').evaluate(el=>document.activeElement===el),true);
  assert.deepEqual(exceptions,[]);
  assert.deepEqual(external,[]);
  console.log('CAPACITY_BROWSER_WORKFLOW_PASS Login/App Centre, shortage 5000, hold/cancel, concurrency, copy, XLSX, PDF, five locales, seven widths '+out);
  await second.close();await context.close();
 }
}
new CapacityBrowserProof().run().catch(error=>{console.error(error);process.exitCode=1;});
