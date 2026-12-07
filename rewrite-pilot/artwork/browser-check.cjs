const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});
   await page.goto('http://127.0.0.1:8778/launcher/');
   await page.getByLabel('Search apps').fill('label & artwork');
   await page.getByRole('link',{name:/Label & Artwork/}).click();
   await page.getByRole('button',{name:'Review artwork'}).click();
   await page.getByText('Check digit valid',{exact:true}).waitFor();
   assert.equal(await page.locator('#sample-scan').textContent(),'Not recorded for this revision');
   assert.equal(await page.locator('#artwork-state').textContent(),'Not recorded for this revision');
   assert.equal(await page.locator('#release').textContent(),'Not authorised');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   if(width===390)await page.pdf({path:'artwork-practice.pdf',format:'A4'});
   await page.getByLabel('Sample scan record').selectOption('M');
   await page.getByLabel('Artwork review record').selectOption('revoked');
   await page.getByRole('button',{name:'Review artwork'}).click();
   assert.equal(await page.locator('#sample-scan').textContent(),'Recorded in practice');
   assert.equal(await page.locator('#artwork-state').textContent(),'Revoked');
   assert.equal(await page.locator('#release').textContent(),'Not authorised');
   console.log(width+'px: valid checksum, stale or revoked artwork and no print permission PASS');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
