const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [390,1440]){
   const ctx=await browser.newContext({viewport:{width,height:900}});
   const page=await ctx.newPage(), another=await ctx.newPage();
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   const root='http://127.0.0.1:8778';
   await page.goto(root+'/inspection/?practiceRecheck=1');
   await page.getByText('Packing list changed or is not available.',{exact:false}).waitFor();
   await page.goto(root+'/packing/');
   await page.getByRole('button',{name:'Open in Quality Inspection'}).click();
   await page.getByRole('checkbox',{name:/Navy 07/}).check();
   await page.getByRole('checkbox',{name:/White 07/}).check();
   assert.equal(await page.getByRole('checkbox',{name:/White 08/}).isDisabled(),true);
   const review=page.getByRole('button',{name:'Check carton coverage'});
   await review.click();
   await page.locator('#carton-status').getByText('12 available.',{exact:false}).waitFor();
   await page.getByRole('checkbox',{name:/Navy 07/}).uncheck();
   await page.getByRole('checkbox',{name:/Navy 08/}).check();
   await page.getByLabel('White 07 · M checked').fill('6');
   await page.getByLabel('Navy 08 · M checked').fill('4');
   await page.getByLabel('Navy 08 · L checked').fill('2');
   await review.click();
   await page.locator('#carton-status').getByText('12 checked.',{exact:false}).waitFor();
   await page.getByLabel('Navy 08 · L checked').fill('3');
   await review.click();
   await page.locator('#carton-status').getByText('13 pieces checked across both colours and sizes.',{exact:false}).waitFor();
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   await another.goto(root+'/packing/');
   await another.getByRole('button',{name:'Simulate revised packing list'}).click();
   await page.locator('#carton-status').getByText('Packing list changed or is not available.',{exact:false}).waitFor();
   assert.equal(await review.isVisible(),false);
   await another.getByRole('button',{name:'Open in Quality Inspection'}).click();
   await another.getByRole('button',{name:'Check carton coverage'}).waitFor();
   assert.match(another.url(),/practiceRecheck=2$/);
   assert.deepEqual(errors,[]);
   console.log(width+'px: Packing to Inspection; coverage, actual counts, and stale revision PASS');
   await ctx.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
