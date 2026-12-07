const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});
   await page.goto('http://127.0.0.1:8778/launcher/');
   await page.getByLabel('Search apps').fill('factory capacity');
   await page.getByRole('link',{name:/Factory Capacity/}).click();
   await page.getByRole('button',{name:'Check capacity'}).click();
   await page.getByText('Insufficient capacity',{exact:true}).waitFor();
   assert.equal(await page.locator('#remaining').textContent(),'20,000 pieces');
   assert.equal(await page.locator('#shortfall').textContent(),'10,000 pieces');
   assert.equal(await page.getByRole('button',{name:'Save practice proposal'}).count(),0);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   if(width===390)await page.pdf({path:'capacity-practice.pdf',format:'A4'});
   await page.getByLabel('Committed practice pieces').fill('0');
   await page.getByRole('button',{name:'Check capacity'}).click();
   await page.getByRole('button',{name:'Save practice proposal'}).click();
   await page.getByText('Proposal 1: 30,000 pieces · Not booked').waitFor();
   await page.getByRole('button',{name:'Check capacity'}).click();
   assert.equal(await page.locator('#remaining').textContent(),'50,000 pieces');
   await page.getByLabel('Pieces per workday').fill('');
   await page.getByRole('button',{name:'Check capacity'}).click();
   await page.getByText('Rate needed',{exact:true}).waitFor();
   console.log(width+'px: exact shortfall, proposal not booked and unknown output PASS');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
