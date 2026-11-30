/** Real Chromium using local HTTP, synthetic workbooks, native print path,
 * and a stored Packing record proving independent reconciliation state. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright'),XLSX=require('../../../js/vendor/xlsx.full.min.js');
const {PackingWorkbook}=require('../po-packing-check.js');
const root=path.resolve(__dirname,'../../..'),out=process.env.VESA_PACKING_CHECK_OUT||path.join(root,'output','playwright','po-packing-check');
class PackingCheckBrowserProof{
 async run(){
  const server=http.createServer((req,res)=>{
   let file=path.resolve(root,'.'+decodeURIComponent(new URL(req.url,'http://localhost').pathname));
   if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
   try{if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
    res.writeHead(200,{'Content-Type':({'.js':'application/javascript','.css':'text/css','.html':'text/html','.png':'image/png','.svg':'image/svg+xml'})[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'}).end(fs.readFileSync(file));
   }catch{res.writeHead(404).end();}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const host='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
  try{
   const ctx=await browser.newContext({viewport:{width:390,height:844},acceptDownloads:true,serviceWorkers:'block'});
   await ctx.addInitScript(()=>{
    localStorage.setItem('vesa.appcentre.session.v1',JSON.stringify({email:'qa@vesaent.com',name:'Synthetic QA',role:'admin',userKey:'qa-vesaent-com',loginAt:'2026-10-16T00:00:00.000Z',expiresAt:'2099-01-01T00:00:00.000Z'}));
    window.print=()=>{window.dispatchEvent(new Event('beforeprint'));window.ppcPrintRows=document.querySelectorAll('.ppc-report tbody tr').length;};
   });
   const page=await ctx.newPage(),errors=[],external=[],wb=new PackingWorkbook(XLSX);
   page.on('pageerror',e=>errors.push(e.message));page.on('request',req=>{if(!req.url().startsWith(host))external.push(req.url());});
   const go=()=>page.goto(host+'/apps/packing-container/',{waitUntil:'domcontentloaded'});
   const action=name=>page.locator('[data-action="'+name+'"]').first().click();
   const reach=name=>page.locator('[data-check="'+name+'"]').click();
   const asFile=(sheets,name)=>({name,mimeType:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',buffer:Buffer.from(wb.bytes(sheets))});
   const poc=['Style','Colour','Size','PO Qty'],shc=['Style','Color','Size','Packed Qty','Carton ID'];
   const add=Array.from({length:84},(_,i)=>['SYNTHETIC-PAGE-'+String(i+1).padStart(3,'0'),'Navy','M',1]);
   const a=asFile([['Preamble',[['Read the next sheet']] ],['PO Details',[['Synthetic purchase order'],poc,['TEE-A','Navy','M',40],['TEE-A','Navy','L',20],['TEE-A','Ivory','M',20],['TEE-B','Jet Black','M',10],...add]]],'synthetic-po.xlsx');
   const sourceRows=[shc,['tee-a','navy','m',13,'0001'],['TEE-A','Navy','M',23,'0002'],['TEE-A','Navy','L',24,'0001'],['TEE-B','Jet Black','M',10,'0003'],['TEE-A','Green','M',20,'0004'],...add];
   const b=asFile([['Cartons',sourceRows]],'synthetic-packing.xlsx');
   const dup=asFile([['Cartons',sourceRows.concat([['TEE-A','Navy','M',23,'0002']])]],'duplicate.xlsx');
   const compare=page.locator('[data-check=compare]');
   const report=page.locator('#ppc-output');
   await go();await action('new');await page.locator('#packDialog [name=buyer]').fill('SYNTHETIC LOCAL PLAN');
   for(const [field,value] of [['factory','DEMO-FACTORY'],['po','SAVE-99'],['style','SAVE-TEE'],['source','QA-REF']])await page.locator('#packDialog [name='+field+']').fill(value);
   await page.locator('#packDialog [type=submit]').click();await action('save');
   const snapshot=()=>page.evaluate(()=>Object.fromEntries(Object.entries(localStorage).filter(([k])=>k.startsWith('vesa.packing-container.records.v1.'))));
   const before=await snapshot();assert.equal(Object.keys(before).length,1);
   await action('po-packing-check');assert.match(page.url(),/#po-packing-check$/);
   assert.equal(await page.locator('#ppc-title').innerText(),'PO vs Packing List Check');
   assert.equal(await page.locator('.vesa-workspace').count(),1);assert.equal(await page.locator('#packingMain').isVisible(),false);
   assert.equal(await compare.isDisabled(),true);
   fs.mkdirSync(out,{recursive:true});fs.writeFileSync(path.join(out,a.name),a.buffer);fs.writeFileSync(path.join(out,b.name),b.buffer);
   const template=page.waitForEvent('download');await reach('template-packed');await (await template).saveAs(path.join(out,'packing-template.xlsx'));
   const example=XLSX.read(fs.readFileSync(path.join(out,'packing-template.xlsx')),{type:'buffer'}).Sheets.Template;
   assert.equal(example.E2.t,'s');assert.equal(example.E2.v,'0001');
   await page.locator('#ppc-po-file').setInputFiles(a);
   await page.locator('#ppc-po-sheet').waitFor();
   assert.match(await page.locator('#packingCheck [role=alert]').innerText(),/one column each/);
   await page.locator('#ppc-po-sheet').selectOption('PO Details');
   await page.locator('#ppc-po-header').fill('2');await page.locator('#ppc-po-header').press('Tab');
   await page.locator('#ppc-packed-file').setInputFiles(dup);await page.waitForFunction(()=>document.body.textContent.includes('Possible duplicate of Excel row 3'));
   assert.equal(await compare.isDisabled(),true);
   await page.locator('#ppc-packed-file').setInputFiles(b);await page.waitForFunction(()=>!document.querySelector('[data-check=compare]').disabled);
   assert.match(await page.locator('.ppc-preview').last().innerText(),/0002/);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),390);
   await reach('compare');
   const rowText=locator=>locator.evaluate(row=>Array.from(row.cells,cell=>cell.lastChild.textContent).join(' '));
   assert.match(await report.innerText(),/174[\s\S]*174[\s\S]*24[\s\S]*24[\s\S]*4/);
   assert.match(await rowText(report.locator('tr[data-result-status=review]').filter({hasText:'−10.00%'})),/40\s+36\s+-4\s+−10\.00%\s+Tolerance not set/);
   assert.match(await report.innerText(),/Missing from packing/);assert.match(await report.innerText(),/Not ordered/);
   assert.equal(await report.locator('tbody tr').count(),80);
   await page.locator('#ppc-rule-short').fill('10');assert.equal(await report.locator('table').count(),0);
   await reach('compare');assert.match(await report.locator('[role=alert]').innerText(),/both percentages/);
   await page.locator('#ppc-rule-excess').fill('19.99');await page.locator('#ppc-rule-source').fill('SYNTHETIC PO-01 tolerance note');
   await reach('compare');
   assert.match(await rowText(report.locator('tr[data-result-status=within]')),/40\s+36\s+-4/);
   assert.match(await rowText(report.locator('tr[data-result-status=outside]')),/20\s+24\s+\+4/);
   const event=page.waitForEvent('download');await reach('excel');
   await (await event).saveAs(path.join(out,'po-packing-check.xlsx'));
   const digital=XLSX.read(fs.readFileSync(path.join(out,'po-packing-check.xlsx')),{type:'buffer'});assert.deepEqual(digital.SheetNames,['Summary','Comparison']);
   const digitalRows=XLSX.utils.sheet_to_json(digital.Sheets.Comparison,{header:1});
   assert.equal(digitalRows.length,90);
   assert.deepEqual(digitalRows.find(r=>r[0]==='TEE-A'&&r[2]==='M'&&r[1]==='Navy').slice(3),[40,36,-4,-10,'Within tolerance','3','2, 3']);
   await reach('pdf');assert.equal(await page.evaluate(()=>window.ppcPrintRows),89);
   await page.emulateMedia({media:'print'});
   assert.equal(await page.locator('#packingMain').isVisible(),false);
   assert.equal(await page.locator('.ppc-flow').isVisible(),false);
   await page.pdf({path:path.join(out,'po-packing-check.pdf'),preferCSSPageSize:true,printBackground:true});
   await page.emulateMedia({media:'screen'});
   assert.equal(await report.locator('tbody tr').count(),80);
   for(const [lang,text] of [['bn','PO ও প্যাকিং লিস্ট মিল'],['hi','PO और पैकिंग सूची की जाँच'],['ta','கொள்முதல் ஆணை மற்றும் பொதிப் பட்டியல் ஒப்பீடு'],['es','Cotejo de PO y lista de empaque'],['en','PO vs Packing List Check']]){
     await page.evaluate(locale=>window.VesaPrefs.setLanguage(locale),lang);
     assert.equal(await page.locator('#ppc-title').innerText(),text);
     assert.equal(await report.locator('tr[data-result-status=within]').count(),1);
   }
   await page.setViewportSize({width:320,height:720});assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),320);
   await page.locator('#ppc-results').scrollIntoViewIfNeeded();await page.screenshot({path:path.join(out,'po-packing-check-mobile.png')});
   const exception=report.locator('tr[data-result-status=outside]');
   await exception.scrollIntoViewIfNeeded();
   await exception.screenshot({path:path.join(out,'po-packing-check-mobile-exception.png')});
   assert.equal(await exception.locator('.ppc-row-label').first().isVisible(),true);
   await reach('back');assert.equal(await page.locator('#packingMain').isVisible(),true);assert.match(await page.locator('#packingMain').innerText(),/SAVE-99/);
   assert.deepEqual(await snapshot(),before,'separate check must not mutate a saved Packing plan');
   await page.goto(host+'/apps/packing-container/#po-packing-check',{waitUntil:'domcontentloaded'});
   await page.locator('#ppc-title').waitFor();
   assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
   console.log('PO PACKING CHECK BROWSER PASS: local .xlsx/template, file/sheet/header preview, reupload after duplicate, no-offset union, documented tolerance, typed Excel, full multipage PDF, five locales, 320/390 mobile widths, no Packing record change or network.');
  }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
 }
}
new PackingCheckBrowserProof().run().catch(error=>{console.error(error);process.exitCode=1;});
