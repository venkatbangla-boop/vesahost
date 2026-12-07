const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for (const width of [390,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});
   const errors=[];page.on('pageerror',err=>errors.push(String(err)));
   await page.goto('http://127.0.0.1:8778/tna/');
   assert.equal(await page.getByRole('button',{name:'Build draft plan'}).count(),0);
   await page.getByRole('link',{name:'Back to purchase order'}).click();
   await page.getByRole('button',{name:'Check order'}).click();
   await page.getByRole('button',{name:'Save checked copy'}).click();
   assert.equal(await page.getByRole('button',{name:'Open T&A draft'}).count(),0);
   for(const size of ['M','L'])await page.getByLabel('Factory quantity for size '+size).fill('30');
   await page.getByRole('button',{name:'Check order'}).click();
   await page.getByRole('button',{name:'Save checked copy'}).click();
   await page.getByRole('button',{name:'Open T&A draft'}).click();
   await page.getByText('PRACTICE-01 · R2 · Practice factory · 60 pieces').waitFor();
   await page.getByRole('button',{name:'Build draft plan'}).click();
   await page.getByText('Planned finish:',{exact:false}).waitFor();
   assert.equal(await page.locator('#milestones li').count(),14);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   await page.screenshot({path:'tna-'+width+'.png',fullPage:true});
   await page.getByLabel('Milestone',{exact:true}).selectOption('procure');
   await page.getByLabel('Reported completion date').fill('2026-12-10');
   await page.getByLabel('Date reported',{exact:true}).fill('2026-12-11');
   await page.getByLabel('Practice source note').fill('Practice material log');
   await page.getByRole('button',{name:'Record reported date'}).click();
   await page.getByText('Plan: 2026-12-11 · Forecast: 2026-12-15 · Reported: Not recorded',{exact:true}).waitFor();
   await page.locator('#status').getByText(/Forecast finish:/).waitFor();
   const dates=await page.locator('#date-series time').evaluateAll(nodes=>nodes.map(n=>n.dateTime));
   assert.equal(dates.length,3);assert.ok(dates[1]>dates[0]);assert.equal(dates[2],'2026-12-25');
   if(width===390&&process.env.VESA_TNA_SCREENSHOT)await page.locator('#results').screenshot({path:process.env.VESA_TNA_SCREENSHOT});
   await page.getByText('Plan: 2026-12-08 · Forecast: 2026-12-10 · Reported: 2026-12-10 · 2 days late').waitFor();
   await page.getByRole('button',{name:'Compare two practice options'}).click();
   await page.getByText('Split · USD 1,100 extra',{exact:false}).waitFor();
   await page.getByText('Wait · USD 400 extra',{exact:false}).waitFor();
   assert.equal(await page.locator('#options').getByText('Needs review',{exact:false}).count(),2);
   await page.getByRole('button',{name:'Save plan copy'}).click();
   await page.reload();
   await page.getByRole('button',{name:'Open plan copy 1'}).click();
   await page.getByText('Plan: 2026-12-08 · Forecast: 2026-12-10 · Reported: 2026-12-10 · 2 days late').waitFor();
   await page.getByRole('button',{name:'Preview plan report'}).click();
   assert.equal(await page.locator('#plan-report-rows tr').count(),14);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   if(width===390)await page.pdf({path:'tna-practice.pdf',format:'A4'});
   await page.getByLabel('Sewing output (pieces per workday)').fill('');
   await page.getByRole('button',{name:'Build draft plan'}).click();
   await page.getByText('Finish not available. Add a sewing output rate.').waitFor();
   assert.deepEqual(errors,[]);
   console.log(width+'px: draft PO gate, saved current reference, 14 milestones, actual delay, recovery, reopen, print preview and no assumed finish PASS');
   await page.close();
  }
 } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
