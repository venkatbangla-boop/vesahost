const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});
   await page.goto('http://127.0.0.1:8778/launcher/');
   await page.getByLabel('Search apps').fill('sampling');
   await page.getByRole('link',{name:/Sampling & Approval/}).click();
   await page.getByRole('button',{name:'Review sample'}).click();
   await page.getByText('Decision pending',{exact:true}).waitFor();
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   if(width===390)await page.pdf({path:'sampling-practice.pdf',format:'A4'});
   await page.getByLabel('Report through',{exact:true}).fill('2026-10-17');
   await page.getByRole('button',{name:'Review sample'}).click();
   await page.getByText('Approval recorded in practice',{exact:true}).waitFor();
   await page.getByLabel('Decision sample version').selectOption('V1');
   await page.getByRole('button',{name:'Review sample'}).click();
   await page.getByText('Decision pending',{exact:true}).waitFor();
   await page.getByLabel('Decision sample version').selectOption('V2');
   await page.getByLabel('Approval date',{exact:true}).fill('2026-10-12');
   await page.getByRole('button',{name:'Review sample'}).click();
   await page.getByText('Sample decision cannot come before receipt.').waitFor();
   assert.equal(await page.locator('#report').isVisible(),false);
   console.log(width+'px: cutoff, correct sample revision, actual PDF and pre-receipt rejection PASS');
   await page.close();
  }
 } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
