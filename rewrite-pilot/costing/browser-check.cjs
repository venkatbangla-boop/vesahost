const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});
   await page.goto('http://127.0.0.1:8778/launcher/');
   await page.getByLabel('Search apps').fill('costing');
   await page.getByRole('link',{name:/Costing/}).click();
   await page.getByRole('button',{name:'Calculate cost'}).click();
   assert.equal(await page.locator('#per-ordered').textContent(),'USD 0.25');
   assert.equal(await page.locator('#per-saleable').textContent(),'USD 0.263158');
   assert.equal(await page.locator('#price').textContent(),'USD 2.50');
   await page.getByRole('button',{name:'Prepare factory draft'}).click();
   await page.getByText('USD 2.35 per piece',{exact:true}).waitFor();
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   if(width===390)await page.pdf({path:'costing-practice.pdf',format:'A4'});
   await page.getByLabel('Commission basis').selectOption('base');
   await page.getByLabel('Saleable pieces').fill('');
   await page.getByRole('button',{name:'Calculate cost'}).click();
   assert.equal(await page.locator('#per-saleable').textContent(),'Unknown');
   assert.equal(await page.locator('#price').textContent(),'USD 2.49');
   console.log(width+'px: costing denominators, explicit basis and factory-only print PASS');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
