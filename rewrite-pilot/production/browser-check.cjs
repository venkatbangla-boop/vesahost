const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});
   await page.goto('http://127.0.0.1:8778/launcher/');
   await page.getByLabel('Search apps').fill('production tracker');
   await page.getByRole('link',{name:/Production Tracker/}).click();
   await page.getByRole('button',{name:'Record transfer check'}).click();
   await page.getByText('5 pieces not matched',{exact:true}).waitFor();
   assert.equal(await page.locator('#wip').textContent(),'0 / 0');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   if(width===390)await page.pdf({path:'production-practice.pdf',format:'A4'});
   await page.getByLabel('Sewing received').fill('15');
   await page.getByRole('button',{name:'Record transfer check'}).click();
   await page.getByText('Sewing output exceeds pieces available.').waitFor();
   assert.equal(await page.locator('#report').isVisible(),false);
   await page.getByLabel('Sewing good output').fill('15');
   await page.getByRole('button',{name:'Record transfer check'}).click();
   await page.getByText('Reported counts match',{exact:true}).waitFor();
   await page.getByText('Observation 1: 15 sent / 20 received').waitFor();
   await page.getByText('Observation 2: 15 sent / 15 received').waitFor();
   console.log(width+'px: 5-piece mismatch, negative stock blocked, correction preserves original PASS');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
