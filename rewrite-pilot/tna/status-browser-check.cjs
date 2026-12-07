const assert=require('node:assert/strict');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [390,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});
   await page.goto('http://127.0.0.1:8778/order/');
   for(const size of ['M','L'])await page.getByLabel('Factory quantity for size '+size).fill('30');
   for(const name of ['Check order','Save checked copy','Open T&A draft','Build draft plan'])await page.getByRole('button',{name,exact:true}).click();
   await page.getByLabel('Milestone',{exact:true}).selectOption('procure');
   await page.getByLabel('Reported completion date').fill('2026-12-08');
   await page.getByLabel('Date reported',{exact:true}).fill('2026-12-26');
   await page.getByLabel('Practice source note').fill('Practice booking record');
   await page.getByRole('button',{name:'Record reported date'}).click();
   await page.getByText('Departure needs an update. No departure reported as of 2026-12-26.').waitFor();
   assert.equal(await page.locator('[data-kind=forecast] time').count(),0);
   assert.equal(await page.locator('[data-kind=original] time').getAttribute('datetime'),'2026-12-25');
   assert.equal(await page.locator('[data-kind=target] time').getAttribute('datetime'),'2026-12-25');
   assert.equal(await page.getByRole('button',{name:/Compare two practice options/}).isVisible(),false);
   await page.getByRole('button',{name:'Save plan copy'}).click();
   await page.reload();
   await page.getByRole('button',{name:'Open plan copy 1'}).click();
   await page.getByRole('button',{name:'Preview plan report'}).click();
   await page.getByText('Status date: 2026-12-26 · Departure: Needs update').waitFor();
   const pdf=await page.pdf({format:'A4'});
   const text=execFileSync('pdftotext',['-','-'],{input:pdf,encoding:'utf8'});
   assert.match(text,/Status date: 2026-12-26 · Departure: Needs update/);
   assert.match(text,/Planned departure\s+2026-12-25\s+Needs update/);
   console.log(width+'px: past departure withheld; original/target retained; saved report and actual PDF agree');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
