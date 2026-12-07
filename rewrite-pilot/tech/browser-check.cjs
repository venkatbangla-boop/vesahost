const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});
   await page.goto('http://127.0.0.1:8778/launcher/');
   await page.getByLabel('Search apps').fill('tech pack');
   await page.getByRole('link',{name:/Tech Pack/}).click();
   await page.getByRole('button',{name:'Prepare draft'}).click();
   assert.equal(await page.locator('#rows tr').count(),1);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   await page.getByRole('button',{name:'Open 1,500-row practice example'}).click();
   await page.getByText('1,500 measurement rows',{exact:true}).waitFor();
   assert.equal(await page.locator('#rows tr').count(),1500);
   assert.equal(await page.locator('#rows tr').last().locator('td').first().textContent(),'Practice point 1500');
   if(width===390)await page.pdf({path:'tech-practice.pdf',format:'A4'});
   console.log(width+'px: manual measurement, draft scope and paginated 1,500 rows PASS');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
