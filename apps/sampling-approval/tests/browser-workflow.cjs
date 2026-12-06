/* APP-04 browser acceptance: real Chromium, synthetic sources, no hidden networks. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright'),XLSX=require('../../../js/vendor/xlsx.full.min.js');
const root=path.resolve(__dirname,'../../..'),out=path.join(root,'output','playwright');
class SamplingBrowserProof{
 async run(){
  const server=http.createServer((req,res)=>{
   const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
   let file=path.resolve(root,'.'+pathname);
   if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
   try{
    if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
    const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css',
     '.json':'application/json','.png':'image/png','.ico':'image/x-icon',
     '.svg':'image/svg+xml'}[path.extname(file)]||'application/octet-stream';
    res.writeHead(200,{'Content-Type':mime,'Cache-Control':'no-store'}).end(fs.readFileSync(file));
   }catch{res.writeHead(404).end();}
  });
  await new Promise(ok=>server.listen(0,'127.0.0.1',ok));
  const host='http://127.0.0.1:'+server.address().port;
  const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,
   args:['--no-sandbox','--disable-gpu','--disable-dev-shm-usage']});
  const context=await browser.newContext({viewport:{width:1280,height:900},acceptDownloads:true});
  await context.addInitScript(()=>localStorage.setItem('vesa.appcentre.session.v1',JSON.stringify({
   email:'synthetic-sampling@vesaent.com',name:'SYNTHETIC QA',role:'admin',
   userKey:'synthetic-sampling-vesaent-com',loginAt:'2026-10-17T00:00:00Z',
   expiresAt:'2099-01-01T00:00:00Z'})));
  const page=await context.newPage(),errors=[],external=[];
  await page.addInitScript(()=>{window.__vesaTestPrintCalls=0;window.print=()=>{window.__vesaTestPrintCalls++;};});
  page.on('pageerror',e=>errors.push(e.message));
  page.on('request',request=>{if(!request.url().startsWith(host))external.push(request.url());});
  const action=async(name,id)=>page.locator('[data-action="'+name+'"]'+(id?'[data-id="'+id+'"]':'')).first().click();
  const put=async values=>{for(const [name,value] of Object.entries(values)){
    const el=page.locator('#saDialog [name="'+name+'"]');
    if(!await el.count())throw Error('Missing form input '+name);
    if(await el.evaluate(x=>x.tagName==='SELECT'))await el.selectOption(String(value));
    else await el.fill(String(value));
  }};
  const submit=async()=>{
   await page.locator('#saDialog form button[type=submit]').click();
   await page.locator('#saDialog[open]').waitFor({state:'hidden',timeout:9000});
  };
  const saved=async()=>page.evaluate(()=>{
   const key=Object.keys(localStorage).find(k=>k.startsWith('vesa.sampling-approval.records.v1.'));
   return JSON.parse(localStorage.getItem(key)).records;
  });
  try{
   await page.goto(host+'/apps/',{waitUntil:'domcontentloaded'});
   const link=page.locator('a[href="/apps/sampling-approval/"]');
   assert.equal(await link.count(),1,'App Centre should list sampling once.');
   await link.click();
   await page.locator('[data-action=new]').waitFor({timeout:9000});
   assert.equal(await page.locator('.vesa-workspace').count(),1);
   assert.equal(await page.locator('[data-vesa-menu]').count(),6);
   // Seven real sections are discoverable without creating buyer approvals.
   const stages=['summary','categories','rounds','decisions','revisions','exceptions','reports'];
   const previews=page.locator('.sa-journey [data-action="preview"]');
   const noRequest=()=>page.evaluate(()=>Object.keys(localStorage).every(k=>!k.startsWith('vesa.sampling-approval.records.v1.')));
   assert.equal(await previews.count(),7);
   const labels=await previews.evaluateAll(buttons=>buttons.map(button=>[
     button.getAttribute('aria-label'),
     document.getElementById(button.getAttribute('aria-describedby'))?.textContent,
   ]));
   assert.equal(new Set(labels.map(([label])=>label)).size,7);
   assert(labels.every(([label,hint])=>label&&hint),'Practice rows retain distinct names and their hints.');

   assert(await noRequest(),'No local request before practice');
   fs.mkdirSync(out,{recursive:true});
   for(const width of [320,390,1440]){
    await page.setViewportSize({width,height:850});
    assert.equal(await previews.count(),7,width+'px seven sample steps');
    const geometry=await page.evaluate(()=>({width:innerWidth,scroll:document.documentElement.scrollWidth,
      heights:[...document.querySelectorAll('.sa-journey .sa-btn')].map(x=>x.getBoundingClientRect().height)}));
    assert(geometry.scroll<=geometry.width+1,width+'px journey does not overflow page');
    assert(geometry.heights.every(x=>x>=44),width+'px touch controls at least 44px high');
    await page.screenshot({path:path.join(out,'sampling-g4-home-'+width+'.png'),fullPage:true});
   }
   await page.setViewportSize({width:390,height:850});
   for(const stage of stages){
    await page.locator('.sa-journey [data-action="preview"][data-id="'+stage+'"]').click();
    assert.equal(await page.locator('.sa-tabs [data-action="'+stage+'"]').getAttribute('aria-current'),'true',stage+' opens the real sample panel');
    assert.match(await page.locator('#saMain').innerText(),/Practice example \(read-only\)/,stage+' remains explicitly fictional');
    assert(await page.locator('#saMain [data-action="save"]').isDisabled(),stage+' cannot save in practice');
    assert(await noRequest(),stage+' must not create local request');
    if(stage==='reports')await page.screenshot({path:path.join(out,'sampling-g4-mobile-evidence-reports.png')});
    await action('home');
   }
   await page.setViewportSize({width:1280,height:900});
   assert(await noRequest(),'No record created by seven previews');
   // G5-07: First editable field and keyboard focus restoration on live forms.
   await action('new');
   assert.equal(await page.evaluate(()=>document.activeElement?.name),'buyer','New Sample Request starts at Buyer');
   await page.keyboard.press('Escape');
   await page.locator('#saDialog[open]').waitFor({state:'hidden'});
   await page.waitForFunction(()=>document.activeElement?.dataset?.action==='new');
   assert(await noRequest(),'Closing unsaved request must not create local records');
   await action('new');
   await put({buyer:'SYNTHETIC BUYER',poNo:'SYN-PO-123',style:'SYN-TEE',
     factory:'SYNTHETIC FACTORY',requirementsSource:'SYNTHETIC BUYER SAMPLE PLAN',
     currentTechRevision:'SPEC-V1',currentTechSource:'SYNTHETIC TECH REV SOURCE',
     currentArtworkRevision:'ART-V1',currentArtworkSource:'SYNTHETIC ARTWORK SOURCE'});await submit();
   assert.equal((await saved())[0].categories.length,0);
   // Fit is defined by buyer evidence, not a global auto-required template.
   await action('category');
   assert.equal(await page.evaluate(()=>document.activeElement?.name),'categoryName','Buyer category starts at category name');
   await put({categoryName:'Fit Sample',categorySource:'SYNTHETIC BUYER FIT REQUIREMENT',
    buyerAuthority:'SYNTHETIC BUYER TECH DEPARTMENT'});
   await page.locator('#saDialog [name=requiredFlag]').check();await submit();
   await action('category');
   await put({categoryName:'PP Sample',categorySource:'SYNTHETIC BUYER PP REQUIREMENT',
    buyerAuthority:'SYNTHETIC BUYER PRODUCTION TEAM'});
   await page.locator('#saDialog [name=requiredFlag]').check();await submit();
   await action('round');
   assert.equal(await page.evaluate(()=>document.activeElement?.name),'category','Sample round starts at category selection');
   await put({roundNo:'1',physicalId:'SYN-FIT-001',colour:'Navy',size:'M',quantity:'2',
    requestDate:'2026-10-01',requiredDate:'2026-10-10',calendarBasis:'calendar',
    calendarSource:'SYNTHETIC BUYER SAMPLE CALENDAR'});await submit();
   await action('rounds');await action('dispatch');
   await put({sentDate:'2026-10-04',dispatchSource:'SYNTHETIC TRACKING REF 001'});await submit();
   await action('rounds');await action('receipt');
   await put({receivedDate:'2026-10-05',receiptSource:'SYNTHETIC BUYER RECEIPT 001'});await submit();
   await action('decision');
   assert.equal(await page.evaluate(()=>document.activeElement?.name),'physicalId','Buyer decision starts at sample round');
   await put({decisionStatus:'rejected',decisionParty:'buyer',actor:'SYNTHETIC BUYER',
    decisionDate:'2026-10-06',authority:'SYNTHETIC BUYER APPROVER SOURCE',
    decisionEvidence:'SYNTHETIC BUYER EMAIL 001',
    comments:'SYNTHETIC: shoulder fit correction required'});await submit();
   await page.setViewportSize({width:390,height:844});
   await action('rounds');
   const currentRejected=(await saved())[0].rounds[0];
   const originalRejection=JSON.stringify((await saved())[0].decisions[0]);
   assert.match(await page.locator('.sa-resubmit').innerText(),/Rejected sample: next steps/);
   await page.evaluate(()=>window.VesaPrefs.setLanguage('es'));
   assert.match(await page.locator('.sa-resubmit').innerText(),/Muestra rechazada/);
   await page.evaluate(()=>window.VesaPrefs.setLanguage('en'));
   await page.locator('.sa-resubmit [data-action="revision"]').click();
   assert.equal(await page.evaluate(()=>document.activeElement?.name),'revisionFrom','Revision request starts at prior round');
   assert.equal(await page.locator('#saDialog [name="revisionFrom"]').inputValue(),currentRejected.id);
   await put({revisionReason:'SYNTHETIC SHOULDER FIT REWORK',
    revisionBy:'SYNTHETIC BUYER',revisionDate:'2026-10-07',
    revisionEvidence:'SYNTHETIC BUYER REVISE MESSAGE'});await submit();
   await page.locator('.sa-resubmit [data-action="round"]').click();
   assert.equal(await page.locator('#saDialog [name="category"]').inputValue(),currentRejected.categoryId);
   assert.equal(await page.locator('#saDialog [name="roundNo"]').inputValue(),'2');
   await put({roundNo:'2',physicalId:'SYN-FIT-002',colour:'Navy',size:'M',quantity:'2',
    requestDate:'2026-10-08',requiredDate:'2026-10-16',calendarBasis:'calendar',
    calendarSource:'SYNTHETIC BUYER SAMPLE CALENDAR'});await submit();
   assert.equal(await page.locator('.sa-resubmit').count(),0,'Historical rejection is not shown as a current resubmission task.');
   assert.equal(JSON.stringify((await saved())[0].decisions[0]),originalRejection);
   await page.setViewportSize({width:1280,height:900});
   await action('rounds');
   await action('dispatch',null);
   await put({sentDate:'2026-10-10',dispatchSource:'SYNTHETIC TRACKING REF 002'});await submit();
   await action('rounds');
   await action('receipt',null);
   await put({receivedDate:'2026-10-12',receiptSource:'SYNTHETIC BUYER RECEIPT 002'});await submit();
   await action('rounds');
   const second=(await saved())[0].rounds[1].id;
   await action('decision',second);
   await put({decisionStatus:'approved',decisionParty:'buyer',actor:'SYNTHETIC BUYER APPROVER',
    decisionDate:'2026-10-14',authority:'SYNTHETIC BUYER APPROVAL MATRIX',
    decisionEvidence:'SYNTHETIC SIGNED APPROVAL EMAIL',
    comments:'SYNTHETIC FIT ACCEPTED'});await submit();
   let p=(await saved())[0];
   assert.equal(p.decisions.length,2);assert.equal(p.decisions[0].status,'rejected');
   const frozen=JSON.stringify(p.decisions[0]);
   await action('summary');
   assert.match(await page.locator('.sa-grid').innerText(),/2/);
   assert.equal(await page.locator('body').getAttribute('data-vesa-workspace'),null);
   // A new tech revision invalidates effective buyer approval; prior signed comment stays unchanged.
   await action('header');await put({currentTechRevision:'SPEC-V2',
     currentTechSource:'SYNTHETIC TECH REVISION V2'});await submit();
   p=(await saved())[0];
   assert.equal(JSON.stringify(p.decisions[0]),frozen);
   const derived=await page.evaluate(()=>{
    const app=window.VesaSampling360;return app.E.summarize(app.current,'2026-10-18');
   });
   assert.equal(derived.statuses[0].status,'stale-review');
   assert.equal(derived.buyerApproved,0);
   assert.equal(derived.unresolved,2);
   await action('asof');await put({asOf:'2026-10-18'});await submit();
   await action('exceptions');
   assert.match(await page.locator('.sa-card').last().innerText(),/Stale|Review/i);
   // Safe reviewed reference; no self-issued PPM GO.
   await action('reference-export');
   await put({reviewer:'SYNTHETIC LOCAL SOURCE REVIEWER',reviewDate:'2026-10-18'});
   await page.locator('#saDialog [name=reviewed]').check();
   const refEvent=page.waitForEvent('download');await submit();
   fs.mkdirSync(out,{recursive:true});
   const refPath=path.join(out,'sampling-app04-reviewed-reference.json');
   await (await refEvent).saveAs(refPath);
   const ref=JSON.parse(fs.readFileSync(refPath,'utf8'));
   assert.equal(ref.displaySnapshot.notPPMGo,true);
   assert.equal(ref.displaySnapshot.categories[0].status,'stale-review');
   assert.equal(ref.displaySnapshot.categories[1].status,'needs-information');
   assert.equal(ref.sourceApp,'VESA Sampling & Approval 360');
   await action('reports');
   const xlsEvent=page.waitForEvent('download');await action('excel');
   const xlsPath=path.join(out,'sampling-app04-synthetic.xlsx');
   await (await xlsEvent).saveAs(xlsPath);
   const workbook=XLSX.read(fs.readFileSync(xlsPath),{type:'buffer'});
   assert.deepEqual(workbook.SheetNames,['Request Summary','Buyer Categories','Submission Tracker',
     'Approval Comments','Revision Overdue','Revision Requests','Evidence Register','Manual Cross-App Refs']);
   assert.equal(workbook.Sheets['Submission Tracker'].F2.t,'n');
   assert.equal(workbook.Sheets['Submission Tracker'].F2.v,2);
   const pdfPath=path.join(out,'sampling-app04-report.pdf');
   // A phone-width operator reopens the actual saved record and requests native print.
   await action('save');
   await page.reload({waitUntil:'domcontentloaded'});
   await action('continue');
   await page.setViewportSize({width:390,height:844});
   await action('reports');
   const nativePrintBefore=await page.evaluate(()=>window.__vesaTestPrintCalls);
   await page.locator('#saMain [data-action="print"]:visible').click();
   assert.equal(await page.evaluate(()=>window.__vesaTestPrintCalls),nativePrintBefore+1);
   await page.emulateMedia({media:'print'});
   assert.equal(await page.locator('#saMain > :visible').count(),1,'Only the report panel is printable');
   assert(await page.locator('.sa-print').isVisible(),'The actual report article is visible in print');
   assert.match(await page.locator('.sa-print').innerText(),/Receipt and Source Revisions/);
   assert.match(await page.locator('.sa-print').innerText(),/SYNTHETIC ARTWORK SOURCE/);
   assert.match(await page.locator('.sa-print').innerText(),/stale-review/);
   assert.match(await page.locator('.sa-print').innerText(),/NOT PPM GO/);
   await page.pdf({path:pdfPath,printBackground:true,landscape:true,preferCSSPageSize:true});
   await page.emulateMedia({media:'screen'});
   await page.setViewportSize({width:1280,height:900});
   assert(fs.statSync(pdfPath).size>3500);
   const copyEvent=page.waitForEvent('download');await action('download');
   const portable=path.join(out,'sampling-app04-synthetic.vesasampling');
   await (await copyEvent).saveAs(portable);
   await page.reload({waitUntil:'domcontentloaded'});await action('continue');
   assert.equal((await saved())[0].revisionRequests.length,1);
   assert.equal((await saved())[0].decisions.length,2);
   await action('home');await action('upload');
   await page.locator('#saFile').setInputFiles(portable);
   await page.locator('#saDialog[open]').waitFor();
   await page.locator('#saClose').click();
   assert.equal((await saved()).length,2);
   const corrupted=path.join(out,'sampling-app04-corrupt.vesasampling');
   fs.writeFileSync(corrupted,fs.readFileSync(portable,'utf8').replace('SYN-FIT-002','ALTERED SAMPLE'));
   const before=JSON.stringify(await saved());
   await page.locator('#saFile').setInputFiles(corrupted);
   await page.locator('#saDialog[open]').waitFor();
   assert.match(await page.locator('#saDialogBody').innerText(),/altered\/unsupported/i);
   await page.locator('#saClose').click();
   assert.equal(JSON.stringify(await saved()),before);
   for(const width of [320,390,768,1280,1440]){
    await page.setViewportSize({width,height:840});
    const measured=await page.evaluate(()=>document.documentElement.scrollWidth);
    assert(measured<=width+1,width+'px body overflow '+measured);
   }
   // Test an actual editable dialog on a 320px handset-sized viewport.
   await page.setViewportSize({width:320,height:720});
   await action('summary');await action('header');
   assert.equal(await page.evaluate(()=>document.activeElement?.name),'buyer','320px edit form starts at Buyer');
   assert((await page.locator('#saDialog').evaluate(el=>el.getBoundingClientRect().width))<=320,
    'Sample header dialog stays inside 320px viewport');
   await page.screenshot({path:path.join(out,'sampling-app04-header-dialog-320.png')});
   await page.keyboard.press('Escape');
   await page.locator('#saDialog[open]').waitFor({state:'hidden'});
   await page.waitForFunction(()=>document.activeElement?.dataset?.action==='header');
   await page.setViewportSize({width:390,height:845});
   await page.screenshot({path:path.join(out,'sampling-app04-mobile.png')});
   await page.setViewportSize({width:1280,height:900});
   for(const [language,word] of [['en','Buyer Categories'],['bn','ক্রেতার স্যাম্পল বিভাগ'],
    ['hi','खरीदार सैंपल श्रेणी'],['ta','Buyer Categories'],['es','Categorías del comprador']]){
    const records=JSON.stringify(await saved());
    await page.locator('[data-vesa-user]').click();
    const settings=page.locator('[data-vesa-settings]');
    await settings.locator('[data-pref-language]').selectOption(language);
    await page.waitForFunction(lang=>document.documentElement.lang===lang,language);
    await page.keyboard.press('Escape');await settings.waitFor({state:'hidden'});
    assert.match(await page.locator('.sa-tabs').innerText(),new RegExp(word));
    await action('home');
    const headings={en:'Practice with a sample request',bn:'স্যাম্পলিং ও অনুমোদনের সাত ধাপ',
      hi:'सैंपलिंग और मंजूरी के सात चरण',ta:'Sampling & Approval — ஏழு வேலைப் பகுதிகள்',es:'Practica con una solicitud de muestra'};
    assert.equal(await page.locator('#saJourneyTitle').innerText(),headings[language]);
    assert.equal(await page.locator('.sa-journey [data-action="preview"]').count(),7);
    await action('continue');
    assert.equal(JSON.stringify(await saved()),records,'Language switching and home/continue preserve source history.');
   }
   await page.reload({waitUntil:'domcontentloaded'});await action('continue');
   assert.equal((await saved())[0].decisions[0].status,'rejected');
   assert.deepEqual(errors,[]);assert.deepEqual(external,[]);
   console.log('SAMPLING-360 CHROMIUM PASS: buyer category and rounds, dispatch/receipt, reject/resubmit/approve, stale source revision, immutable history, XLSX/PDF, reviewed reference, corruption and restore, EN/BN/HI/TA, responsive and zero external requests.');
  }finally{await context.close();await browser.close();await new Promise(ok=>server.close(ok));}
 }
}
new SamplingBrowserProof().run().catch(e=>{console.error(e);process.exitCode=1;});
