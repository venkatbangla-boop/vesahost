// Run against the checkout. Every request is fulfilled locally or blocked.
'use strict';
const {chromium}=require('playwright'),assert=require('node:assert/strict');
const path=require('node:path'),fs=require('node:fs');
const XLSX=require('../js/vendor/xlsx.full.min.js');
const root=path.resolve(__dirname,'..'),origin='https://vesaent.com';
const mime={'.html':'text/html','.css':'text/css','.js':'application/javascript','.png':'image/png',
 '.svg':'image/svg+xml','.webp':'image/webp','.woff2':'font/woff2','.json':'application/json'};
async function local(route){
 const req=route.request(),url=new URL(req.url());
 if(url.origin!==origin||req.method()!=='GET')return route.abort();
 let file=path.resolve(root,'.'+url.pathname);
 if(!file.startsWith(root+path.sep))return route.abort();
 if(fs.statSync(file,{throwIfNoEntry:false})?.isDirectory())file=path.join(file,'index.html');
 if(!fs.existsSync(file))return route.abort();
 await route.fulfill({path:file,contentType:mime[path.extname(file)]||'application/octet-stream'});
}
async function main(){
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']});
 const errors=[];
 try{
  const page=await browser.newPage({serviceWorkers:'block',acceptDownloads:true,viewport:{width:390,height:844}});
  page.setDefaultTimeout(9000);
  await page.route('**/*',local);
  page.on('pageerror',error=>errors.push(error.message));
  const open=async app=>page.goto(origin+'/apps/'+(app?app+'/':''));
  const button=pattern=>page.getByRole('button',{name:pattern}).first().click();
  const action=name=>page.locator('[data-action="'+name+'"]:visible').first().click();
  async function sample(app){
   await open(app);await button(/^Practice Example|^Training Sample/i);
   assert.equal(await page.locator('[data-action="reference-export"]:visible,[data-action="reference-select"]:visible,[data-action="import-po"]:visible,[data-action="export-reference"]:visible').count(),0);
  }
  async function book(click){
   const [download]=await Promise.all([page.waitForEvent('download'),click()]);
   const workbook=XLSX.read(fs.readFileSync(await download.path()),{type:'buffer'});
   return Object.fromEntries(workbook.SheetNames.map(sheet=>[sheet,XLSX.utils.sheet_to_json(workbook.Sheets[sheet],{header:1})]));
  }
  await open('');
  const links=page.locator('#appCatalogue a:visible'),search=page.locator('input[type=search]').first();
  await links.first().waitFor();
  assert.equal(await links.count(),21);
  for(const [term,app] of [['PO schedule','tna'],['carton verification','aql'],['ஆர்டர் தேதிகள்','tna'],['PO vs packing list','packing-container']]){
   await search.fill(term);
   await page.locator('#appCatalogue a[href="/apps/'+app+'/"]:visible').waitFor();
   assert.equal(await links.count(),1);
  }
  await links.first().click();await page.goBack();await links.first().waitFor();
  assert.equal(await search.inputValue(),'PO vs packing list');
  await sample('ppm');
  assert.match(await page.locator('#ppmMobileStatus').innerText(),/123\/124.*1 critical open.*HOLD/);
  await sample('aql');
  await page.locator('[data-example-kind]').first().waitFor();
  assert.deepEqual(await page.locator('[data-example-kind]').allInnerTexts(),['Apparel','Consumer goods']);
  await sample('tna');
  for(const name of ['tna-merch-sheet','tna-merch-scroll','tna-scenario-panel']){
   await page.locator('[data-jump-work]').nth(['tna-merch-sheet','tna-merch-scroll','tna-scenario-panel'].indexOf(name)).click();
   assert(await page.evaluate(c=>document.activeElement.classList.contains(c),name));
  }
  for(const [app,days,sheet,col,values] of [
   ['lc-payment',[12,16],'Payment Obligations',7,[5000,3800]],
   ['claims-disputes',[18,19],'Agreement Balances by Currency',4,[80,50]],
   ['sampling-approval',[14,15],'Approval Comments',2,['rejected','approved']]]){
   await sample(app);
   for(const [i,day] of days.entries()){
    await action('asof');
    await page.locator('dialog[open] input[type=date]').fill('2026-10-'+day);
    await page.locator('dialog[open] button[type=submit]').first().click();
    if(app!=='claims-disputes')await action('report');
    const data=await book(()=>action('excel'));
    assert.equal(data[sheet].at(-1)[col],values[i],app+' '+day);
    if(app==='lc-payment')assert.equal(data['Settlement Ledger'].length,i+1);
    if(app==='sampling-approval'&&!i)assert.doesNotMatch(JSON.stringify(data),/DEMO APPROVAL EMAIL/);
    await action('summary');
   }
  }
  await sample('purchase-order');await action('report');
  const po=await book(()=>action('factory-excel'));
  assert.deepEqual(Object.keys(po),['Factory draft']);
  assert.doesNotMatch(JSON.stringify(po),/FOB|USD|amount|commission|price/i);
  await sample('buyer-crm');await button(/^Draft Reports$/i);
  const crm=await book(()=>action('excel'));
  assert.deepEqual(Object.keys(crm),['Account Summary']);
  assert.deepEqual(crm['Account Summary'].map(r=>r[0]),['Field','Organization','Territory']);
  assert.doesNotMatch(JSON.stringify(crm),/contact|phone|@|consent/i);
  await sample('costing');await button(/^Download Excel Workbook/i);
  for(const key of ['buyer','factory','internal']){
   const rows=await book(()=>page.locator('[data-workbook="'+key+'"]').click());
   const text=JSON.stringify(rows);
   if(key==='internal')assert.match(text,/commission/i);
   else{
    assert.equal(Object.keys(rows).length,1);
    assert.doesNotMatch(text,/commission|margin|base cost/i);
    if(key==='buyer')assert.equal(rows['Buyer quote'].at(-1)[1],2069);
    else assert.doesNotMatch(text,/FOB|USD|price/i);
   }
  }
  assert.deepEqual(errors,[]);
  console.log('PASS directory and Back, PPM, AQL, TNA, 6 cutoff workbooks, 5 recipient and internal workbooks');

  // Re-render the open training status on a locale change without editing or
  // reopening the record. Numbers and release decision must stay unchanged.
  await sample('ppm');
  const settingsButton=page.locator('[data-vesa-user]');
  await settingsButton.waitFor({state:'attached'});
  if(!await settingsButton.isVisible())await page.locator('[data-vesa-mobile-menu]').click();
  await settingsButton.click();
  const choice=page.locator('dialog[data-vesa-settings] [data-pref-language]');
  await choice.selectOption('ta');
  await page.waitForFunction(()=>document.documentElement.lang==='ta');
  assert.match(await page.locator('#ppmMobileStatus').innerText(),
    /123\/124 முடிந்தது · 1 முக்கியத் தடைகள் · HOLD/,
    'Open PPM training status updates on preference change without a record edit');
  console.log('PASS PPM mobile live locale preserves training counts and HOLD');
 }finally{await browser.close();}
}
main().catch(error=>{console.error(error);process.exitCode=1;});
