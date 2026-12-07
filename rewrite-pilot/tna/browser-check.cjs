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
   await page.getByLabel('Sewing output (pieces per workday)').fill('');
   await page.getByRole('button',{name:'Build draft plan'}).click();
   await page.getByText('Finish not available. Add a sewing output rate.').waitFor();
   assert.deepEqual(errors,[]);
   console.log(width+'px: draft PO gate, saved current reference, 14 milestones and no assumed finish PASS');
   await page.close();
  }
 } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
