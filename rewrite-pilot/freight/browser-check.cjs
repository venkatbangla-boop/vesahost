const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});
   await page.goto('http://127.0.0.1:8778/launcher/');
   await page.getByLabel('Search apps').fill('freight quote');
   await page.getByRole('link',{name:/Freight Quote/}).click();
   await page.getByRole('button',{name:'Review freight quotes'}).click();
   const first=await page.locator('#report').textContent();
   assert.match(first,/Comparable on listed basis/);
   await page.getByLabel('Check at').selectOption('2026-12-03T00:30:00+06:00');
   await page.getByRole('button',{name:'Review freight quotes'}).click();
   assert.equal(await page.locator('#report').textContent(),first);
   await page.getByLabel('Quote B basis').selectOption('Different currency');
   await page.getByRole('button',{name:'Review freight quotes'}).click();
   await page.getByText('Review basis, charges or validity',{exact:true}).waitFor();
   assert.doesNotMatch(await page.locator('#quotes').textContent(),/more on this basis/);
   await page.getByLabel('View practice letter for Quote A / PO R2').check();
   await page.getByLabel('Check at').selectOption('2026-12-03T00:00:00Z');
   await page.getByRole('button',{name:'Review freight quotes'}).click();
   assert.match(await page.locator('#quotes').textContent(),/Expired · No current rate/);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   if(width===390)await page.pdf({path:'freight-practice.pdf',format:'A4'});
   console.log(width+'px: same instant, unlike rate basis and expired quote with no booking PASS');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
