const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});
   await page.goto('http://127.0.0.1:8778/launcher/');
   await page.getByLabel('Search apps').fill('fabric & trims');
   await page.getByRole('link',{name:/Fabric & Trims/}).click();
   await page.getByRole('button',{name:'Check materials'}).click();
   await page.getByText('Material lot or BOM version does not match').waitFor();
   assert.equal(await page.locator('#result').textContent(),'0 kg / 0 kg');
   assert.equal(await page.locator('#status').textContent(),'Needs review');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   if(width===390)await page.pdf({path:'materials-practice.pdf',format:'A4'});
   await page.getByLabel('Lot material list').selectOption('V2');
   await page.getByRole('button',{name:'Check materials'}).click();
   await page.getByText('Ready in practice',{exact:true}).waitFor();
   await page.getByLabel('Assigned elsewhere (kg)').fill('100');
   await page.getByRole('button',{name:'Check materials'}).click();
   await page.getByText('Stock allocated to more than one order').waitFor();
   assert.equal(await page.locator('#release').textContent(),'Not authorised');
   console.log(width+'px: zero shortage still blocks stale BOM, corrected practice and allocation conflict PASS');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
