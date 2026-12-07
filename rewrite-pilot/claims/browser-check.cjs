const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});
   await page.goto('http://127.0.0.1:8778/launcher/');
   await page.getByLabel('Search apps').fill('claims');
   await page.getByRole('link',{name:/Claims & Disputes/}).click();
   await page.getByRole('button',{name:'Review claim balance'}).click();
   assert.equal(await page.locator('#open').textContent(),'USD 80.00');
   assert.equal(await page.locator('#receipt').textContent(),'USD 0.00');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   if(width===390)await page.pdf({path:'claims-practice.pdf',format:'A4'});
   await page.getByLabel('Report through',{exact:true}).fill('2026-10-19');
   await page.getByRole('button',{name:'Review claim balance'}).click();
   assert.equal(await page.locator('#open').textContent(),'USD 50.00');
   await page.getByLabel('Oct 19 record').selectOption('Draft credit');
   await page.getByRole('button',{name:'Review claim balance'}).click();
   assert.equal(await page.locator('#open').textContent(),'USD 80.00');
   await page.getByLabel('Oct 19 record').selectOption('Agreement withdrawn');
   await page.getByRole('button',{name:'Review claim balance'}).click();
   assert.equal(await page.locator('#open').textContent(),'Not established');
   console.log(width+'px: earlier balance preserved, scoped receipt, non-settling draft and withdrawal PASS');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
