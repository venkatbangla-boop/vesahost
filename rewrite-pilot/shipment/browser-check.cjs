const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});
   await page.goto('http://127.0.0.1:8778/launcher/');
   await page.getByLabel('Search apps').fill('packing list');
   await page.getByRole('link',{name:/Shipment Documents/}).click();
   await page.getByRole('button',{name:'Review shipment'}).click();
   assert.equal(await page.locator('#dispatch').textContent(),'20');
   assert.equal(await page.locator('#remaining').textContent(),'40');
   assert.equal(await page.locator('#invoice-status').textContent(),'Current acknowledgment pending');
   assert.equal(await page.locator('#gate-status').textContent(),'Recorded on time');
   assert.equal(await page.locator('#vgm-status').textContent(),'Late');
   await page.getByLabel('Current physical carton').selectOption('Navy-08');
   await page.getByRole('button',{name:'Review shipment'}).click();
   await page.getByText('Current packing needs review',{exact:true}).waitFor();
   await page.getByText('Departure not verified',{exact:true}).waitFor();
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   if(width===390)await page.pdf({path:'shipment-practice.pdf',format:'A4'});
   await page.getByLabel('Pieces reported dispatched').fill('61');
   await page.getByRole('button',{name:'Review shipment'}).click();
   await page.getByText('Reported dispatch exceeds the packed or ordered quantity.').waitFor();
   assert.equal(await page.locator('#report').isVisible(),false);
   console.log(width+'px: invoice and carton revision, cutoff, printed caution and excess dispatch PASS');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
