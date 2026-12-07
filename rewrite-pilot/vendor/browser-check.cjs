const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});
   await page.goto('http://127.0.0.1:8778/launcher/');
   await page.getByLabel('Search apps').fill('factory & vendor');
   await page.getByRole('link',{name:/Factory & Vendor/}).click();
   await page.getByRole('button',{name:'Review factory'}).click();
   await page.getByText('Conflicting declarations',{exact:true}).waitFor();
   assert.equal(await page.locator('#reviewed').textContent(),'Not established');
   assert.equal(await page.locator('#certificate').textContent(),'No current document for this site');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   if(width===390)await page.pdf({path:'vendor-practice.pdf',format:'A4'});
   await page.getByLabel('Use information known through').fill('2026-10-13');
   await page.getByRole('button',{name:'Review factory'}).click();
   assert.equal(await page.locator('#declared').textContent(),'80,000 pieces/month');
   assert.equal(await page.locator('#reviewed').textContent(),'Not established');
   await page.getByLabel('Physical factory site').selectOption('South');
   await page.getByRole('button',{name:'Review factory'}).click();
   assert.equal(await page.locator('#certificate').textContent(),'Practice issuer check recorded');
   assert.equal(await page.locator('#booking').textContent(),'Not booked');
   console.log(width+'px: conflicting declarations, historical knowledge and exact certificate site PASS');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
