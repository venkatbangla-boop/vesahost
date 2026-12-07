const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});
   await page.goto('http://127.0.0.1:8778/launcher/');
   await page.getByLabel('Search apps').fill('buyer crm');
   await page.getByRole('link',{name:/Buyer CRM/}).click();
   await page.getByText('Show practice contact details',{exact:true}).click();
   await page.getByText('demo-buyer@example.invalid',{exact:true}).waitFor();
   await page.getByRole('button',{name:'Review next step'}).click();
   await page.getByText('Nothing sent',{exact:true}).waitFor();
   await page.getByRole('button',{name:'Preview share summary'}).click();
   assert.doesNotMatch(await page.locator('#report').textContent(),/example\.invalid|555 0142|PRIVATE|2026-12-08/);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   if(width===390)await page.pdf({path:'crm-practice.pdf',format:'A4'});
   await page.getByLabel('Contact opted out').check();
   await page.getByRole('button',{name:'Review next step'}).click();
   await page.getByText('Follow-up blocked: opted out',{exact:true}).waitFor();
   await page.getByLabel('Practice evidence date').fill('');
   await page.getByRole('button',{name:'Review next step'}).click();
   await page.getByText('A stage change needs dated practice evidence.').waitFor();
   console.log(width+'px: private contacts out of recipient output, opt-out and evidence gate PASS');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
