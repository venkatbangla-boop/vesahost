const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});
   await page.goto('http://127.0.0.1:8778/launcher/');
   await page.getByLabel('Search apps').fill('inspection');
   await page.getByRole('link',{name:/Quality Inspection/}).click();
   await page.getByLabel('Minor AQL').fill('2.5');
   await page.getByRole('button',{name:'Check plan'}).click();
   assert.equal(await page.locator('#plan-result').textContent(),'Needs review · Sampling plan not verified');
   await page.getByLabel('Lot quantity').fill('70');
   await page.getByLabel('Inspection level').selectOption('II');
   await page.getByLabel('Minor AQL').fill('4');
   await page.getByRole('button',{name:'Check plan'}).click();
   assert.equal(await page.locator('#plan-result').textContent(),'Needs review · Sampling plan not verified');
   await page.getByRole('button',{name:'Review observations'}).click();
   await page.getByText('Outside practice limit · 3 of 20 points').waitFor();
   await page.getByText('Not authorised. Buyer disposition is not recorded.').waitFor();
   assert.equal(await page.locator('#packing-result').textContent(),'Difference recorded');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   if(width===390)await page.pdf({path:'inspection-practice.pdf',format:'A4'});
   await page.getByLabel('Outside tolerance').fill('2');
   await page.getByRole('button',{name:'Review observations'}).click();
   await page.getByText('Within practice limit · 2 of 20 points').waitFor();
   await page.getByText('Not authorised. Buyer disposition is not recorded.').waitFor();
   console.log(width+'px: lookup withheld, separate inspection outcomes and no release PASS');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
