/* APP-11 Chromium: device-local midnight classification, explicit override and matching spreadsheet on a touch viewport. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),http=require('node:http'),path=require('node:path');
const {chromium}=require('playwright');
const root=path.resolve(__dirname,'../../..'),output=path.join(root,'output','playwright');
async function run(){
 const server=http.createServer((req,res)=>{
  const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
  let file=path.resolve(root,'.'+pathname);if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
  try{if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
   const type={'.html':'text/html','.js':'application/javascript','.css':'text/css','.png':'image/png','.ico':'image/x-icon','.svg':'image/svg+xml','.woff2':'font/woff2'}[path.extname(file)]||'application/octet-stream';
   res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'}).end(fs.readFileSync(file));
  }catch{res.writeHead(404).end();}
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));const base='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--disable-gpu']});
 const context=await browser.newContext({viewport:{width:390,height:844},timezoneId:'Asia/Dhaka',hasTouch:true,isMobile:true,acceptDownloads:true});
 await context.addInitScript(()=>localStorage.setItem('vesa.appcentre.session.v1',JSON.stringify({email:'synthetic-crm@vesaent.com',name:'SYNTHETIC CRM',role:'admin',userKey:'synthetic-crm-vesaent-com',loginAt:'2026-10-17T00:00:00Z',expiresAt:'2099-01-01T00:00:00Z'})));
 const page=await context.newPage(),errors=[],external=[];await page.clock.setFixedTime(new Date('2026-11-29T18:15:00.000Z'));
 page.on('pageerror',e=>errors.push(e.message));page.on('request',req=>{if(!req.url().startsWith(base))external.push(req.url());});
 const act=async name=>page.locator('[data-action="'+name+'"]').first().tap();
 const fill=async values=>{for(const [key,v]of Object.entries(values)){
  const el=page.locator('#crmDialog [name="'+key+'"]');if(!await el.count())throw Error('CRM form missing '+key);
  if(await el.evaluate(x=>x.tagName==='SELECT'))await el.selectOption(String(v));else await el.fill(String(v));
 }};
 const submit=async()=>{await page.locator('#crmDialog form button[type=submit]').click();await page.locator('#crmDialog[open]').waitFor({state:'hidden',timeout:10000});};
 const records=()=>page.evaluate(()=>{const key=Object.keys(localStorage).find(x=>x.startsWith('vesa.buyer-crm.records.v1.'));return key?JSON.parse(localStorage.getItem(key)).records:[];});
 try{
  fs.mkdirSync(output,{recursive:true});await page.goto(base+'/apps/',{waitUntil:'domcontentloaded'});
  const crmRoute=page.locator('#appCatalogue a[href="/apps/buyer-crm/"]');
  await crmRoute.waitFor({timeout:12000});
  assert.equal(await crmRoute.count(),1,'Buyer CRM must have exactly one shared App Centre card');
  assert.match(await crmRoute.innerText(),/Buyer CRM/i);
  await crmRoute.click();
  assert(page.url().endsWith('/apps/buyer-crm/'),'App Centre navigates to approved Buyer CRM route');
  await page.locator('[data-action="new"]').waitFor({timeout:12000});
  assert.equal(await page.locator('.vesa-workspace').count(),1,'Exactly one global VESA shell');
  assert.equal(await page.locator('[data-vesa-menu]').count(),6,'Six universal menu commands');
  assert.match(await page.locator('body').innerText(),/NON-COMMERCIAL PERSONAL DEMO/i);

  await act('new');await fill({organizationName:'SYNTHETIC DATE CHECK',territory:'SYN QA',sourceRef:'SYN REGISTER'});await submit();
  await act('enquiries');await act('add-enquiry');await fill({category:'Synthetic tees',styleRequest:'SYN TEE',sourceDate:'2026-11-28',sourceRef:'SYN ENQUIRY',requestedQuantity:'10',unit:'pieces'});await submit();
  const eq=(await records())[0].enquiries[0];await act('followups');
  for(const [due,owner] of [['2026-11-29','SYN YESTERDAY'],['2026-11-30','SYN TODAY'],['2026-12-01','SYN TOMORROW']]){
   await act('add-followup');await fill({linkedItem:'enquiry|'+eq.id,owner,createdDate:'2026-11-28',dueDate:due,sourceRef:'SYN REGISTER',followupStatus:'open'});await submit();
  }
  const states=async()=>pRows(await page.locator('#crmMain .crm-table tbody tr').allTextContents());
  const pRows=rows=>Object.fromEntries(rows.map(row=>[row.match(/SYN (YESTERDAY|TODAY|TOMORROW)/)?.[1],row.match(/(due[- ]today|overdue|upcoming)/i)?.[1]]));
  const observed=await states();assert.deepEqual(observed,{YESTERDAY:'overdue',TODAY:'due-today',TOMORROW:'upcoming'});
  const defaultAsOf=await page.evaluate(()=>window.VesaBuyerCRM360.asOf);
  assert.equal(defaultAsOf,'2026-11-30');
  await act('asof');await fill({asOf:'2026-11-29'});await submit();
  const overridden=await states();assert.deepEqual(overridden,{YESTERDAY:'due-today',TODAY:'upcoming',TOMORROW:'upcoming'});
  await act('reports');const dl=page.waitForEvent('download');await act('excel');const file=await (await dl).path();
  const XLSX=require('../../../js/vendor/xlsx.full.min.js');const wb=XLSX.read(fs.readFileSync(file),{type:'buffer'});const rows=wb.SheetNames.flatMap(x=>XLSX.utils.sheet_to_json(wb.Sheets[x],{header:1})).filter(x=>x.some(v=>/SYN (YESTERDAY|TODAY|TOMORROW)/.test(v))).map(r=>r.join(' '));
  assert.deepEqual(pRows(rows),overridden);assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
  await page.clock.setFixedTime(new Date('2026-11-30T00:05:00.000Z'));await page.reload({waitUntil:'domcontentloaded'});await page.waitForFunction(()=>!!window.VesaBuyerCRM360);const control=await page.evaluate(()=>window.VesaBuyerCRM360.asOf);assert.equal(control,'2026-11-30');
  console.log(JSON.stringify({defaultAsOf,observed,overridden,export:pRows(rows),control}));
 }finally{await browser.close();await new Promise(r=>server.close(r));}
}
run().catch(e=>{console.error(e);process.exitCode=1});
