const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});
   await page.goto('http://127.0.0.1:8778/launcher/');
   await page.getByLabel('Search apps').fill('LC & Payment');
   await page.getByRole('link',{name:/LC & Payment/}).click();
   await page.getByRole('button',{name:'Review balance'}).click();
   assert.equal(await page.locator('#credit').textContent(),'USD 0.00');
   assert.equal(await page.locator('#balance').textContent(),'USD 5,000.00');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   if(width===390)await page.pdf({path:'payment-practice.pdf',format:'A4'});
   await page.getByLabel('Report through',{exact:true}).fill('2026-10-20');
   await page.getByRole('button',{name:'Review balance'}).click();
   assert.equal(await page.locator('#balance').textContent(),'USD 3,800.00');
   await page.getByLabel('Evidence type').selectOption('Bank advice');
   await page.getByLabel('Calculated due date').fill('2026-10-11');
   await page.getByRole('button',{name:'Review balance'}).click();
   assert.equal(await page.locator('#advice').textContent(),'USD 1,200.00');
   assert.equal(await page.locator('#balance').textContent(),'USD 5,000.00');
   await page.getByText('Due dates disagree',{exact:true}).waitFor();
   console.log(width+'px: cutoff, partial credit, advice only and due-date conflict PASS');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
