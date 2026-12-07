const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const fixture={format:'VESA-PPM',schema:2,record:{id:'PPM-PRACTICE-LEGACY-01',version:'5.0.0',training:true,updatedAt:'2026-12-07T11:00:00+06:00',meta:{po:'PRACTICE-LEGACY',style:'TEE-01',orderQty:'60'},statuses:{},release:{decision:'GO'},meetingMinutes:{notes:'PRIVATE-MARKER-012'}}};
const file=record=>({name:'meeting.vesappm',mimeType:'application/json',buffer:Buffer.from(JSON.stringify(record))});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [390,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});
   await page.goto('http://127.0.0.1:8778/ppm/');
   const input=page.getByLabel('Choose saved practice copy');
   await input.setInputFiles(file(fixture));
   await page.getByText('PRACTICE-LEGACY',{exact:true}).waitFor();
   assert.doesNotMatch(await page.locator('#legacy-preview').textContent(),/GO|PRIVATE-MARKER/);
   assert.equal(await page.getByRole('button',{name:'Save minutes'}).isVisible(),false);
   assert.equal(await page.evaluate(async()=>[localStorage.length,sessionStorage.length,(await indexedDB.databases()).length].join(',')),'0,0,0');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   await input.setInputFiles(file({...fixture,record:{...fixture.record,training:false}}));
   await page.getByText(/Only practice copies can be previewed/).waitFor();
   assert.equal(await page.locator('#legacy-preview').isVisible(),false);
   assert.equal(await page.locator('#legacy-po').textContent(),'');
   await input.setInputFiles(file(fixture));
   await page.getByText('PRACTICE-LEGACY',{exact:true}).waitFor();
   await page.getByRole('button',{name:'Close preview'}).click();
   assert.equal(await page.locator('#legacy-preview').isVisible(),false);
   await page.reload();
   assert.equal(await page.locator('#legacy-preview').isVisible(),false);
   console.log(width+'px: practice format preview, no imported authority or storage, real-record refusal, close and reload PASS');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
