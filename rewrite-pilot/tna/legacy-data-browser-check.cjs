const assert=require('node:assert/strict');
const path=require('node:path');
const fs=require('node:fs');
const {createHash}=require('node:crypto');
const {chromium}=require('playwright');
const pin={'domain.js':'918fdb19e81a304de535fb887c3febf4635db448','cloud-contracts.js':'95f3292476506d24ee36e15d390875c8e041f7df','storage.js':'1d9468fb9ed00d7ecb81866ad0a5a190424e7c94'};
(async()=>{
 const root=process.env.VESA_LEGACY_ROOT;
 assert.ok(root,'Provide the pinned T&A export files.');
 const legacy=path.resolve(root,'apps/tna/src');
 for(const [file,hash] of Object.entries(pin)){
  const bytes=fs.readFileSync(path.join(legacy,file));assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),hash);
 }
 // Execute the old exporter as a separate test oracle, never in the new browser app.
 const domain=require(path.join(legacy,'domain.js'));
 const storage=require(path.join(legacy,'storage.js'));
 const plan=domain.createPlan({templateId:'denim',buyerName:'SYNTH-BUYER-PRIVATE',factoryName:'SYNTH-FACTORY-PRIVATE',styleNo:'DEMO-TEE',poNumber:'OLD-SYNTH-PO',totalQty:1200,buyerRequiredExFactory:'2026-12-21'},{mode:'local'});
 const fixture=storage.exportCopy(plan);
 assert.equal(storage.importCopy(fixture).order.totalQty,1200);
 const tampered=JSON.parse(fixture);tampered.record.order.totalQty=1300;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [390,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});
   await page.goto('http://127.0.0.1:8778/tna/');
   const pick=page.getByLabel('Choose earlier T&A copy');
   const upload=bytes=>pick.setInputFiles({name:'earlier-plan.json',mimeType:'application/json',buffer:Buffer.from(bytes)});
   await upload(fixture);
   await page.getByText('OLD-SYNTH-PO',{exact:true}).waitFor();
   assert.equal(await page.locator('#old-plan-pieces').textContent(),'1200');
   assert.equal(await page.locator('#old-plan-target').textContent(),'2026-12-21');
   assert.doesNotMatch(await page.locator('#old-plan').textContent(),/SYNTH-(BUYER|FACTORY)-PRIVATE/);
   assert.equal(await page.getByRole('button',{name:'Save plan copy'}).isVisible(),false);
   assert.equal(await page.evaluate(()=>localStorage.length+sessionStorage.length),0);
   await upload(JSON.stringify(tampered));
   await page.getByText('This saved copy appears incomplete or changed.').waitFor();
   assert.equal(await page.locator('#old-plan-fields').isVisible(),false);
   await upload(fixture);await page.getByText('OLD-SYNTH-PO',{exact:true}).waitFor();
   await page.getByRole('button',{name:'Close earlier copy'}).click();
   assert.equal(await page.locator('#old-plan-fields').isVisible(),false);
   await page.reload();
   assert.equal(await page.locator('#old-plan-fields').isVisible(),false);
   console.log(width+'px: exact old exporter round trip, minimal preview, tamper refusal and no storage/handoff');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
