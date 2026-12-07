const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [390,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});
   await page.goto('http://127.0.0.1:8778/order/');
   for(const size of ['M','L'])await page.getByLabel('Factory quantity for size '+size).fill('30');
   for(const name of ['Check order','Save checked copy','Open T&A draft','Build draft plan'])await page.getByRole('button',{name,exact:true}).click();
   const base=await page.locator('#status').textContent();
   const start=await page.locator('#milestones li').first().textContent();
   await page.getByText('Factory working days and closures',{exact:true}).click();
   await page.getByLabel('Factory closure date (optional)').fill('2026-12-08');
   await page.getByRole('button',{name:'Build draft plan'}).click();
   assert.notEqual(await page.locator('#status').textContent(),base);
   await page.locator('#milestones li').first().getByText(/Plan: 2026-12-08 · Forecast: 2026-12-09/).waitFor();
   await page.getByRole('checkbox',{name:'Fri',exact:true}).uncheck();
   await page.getByRole('checkbox',{name:'Sat',exact:true}).check();
   await page.getByRole('button',{name:'Build draft plan'}).click();
   await page.getByRole('button',{name:'Save plan copy'}).click();
   await page.reload();
   await page.getByRole('button',{name:'Open plan copy 1'}).click();
   await page.getByText('Factory working days and closures',{exact:true}).click();
   assert.equal(await page.getByLabel('Factory closure date (optional)').inputValue(),'2026-12-08');
   assert.equal(await page.getByRole('checkbox',{name:'Sat',exact:true}).isChecked(),true);
   assert.equal(await page.getByRole('checkbox',{name:'Fri',exact:true}).isChecked(),false);
   await page.getByRole('button',{name:'Preview plan report'}).click();
   assert.match(await page.locator('#report-calendar').textContent(),/Plan calendar: Mon, Tue, Wed, Thu, Fri .*Forecast calendar: Mon, Tue, Wed, Thu, Sat \(closed 2026-12-08\)/);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   if(width===390)await page.pdf({path:'/tmp/vesa-tna-calendar.pdf',format:'A4'});
   console.log(width+'px: working-day swap and closure retained, baseline fixed, report calendars shown ('+start.slice(0,58)+')');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
