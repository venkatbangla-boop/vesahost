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
   for(const name of ['Check order','Save checked copy','Open T&A draft','Build draft plan','Review PPM practice'])await page.getByRole('button',{name,exact:true}).click();
   await page.getByLabel('Recorded meeting decision').selectOption('Conditional GO');
   await page.getByLabel('Approved sample').selectOption('Passed in practice');
   for(const [label,value] of Object.entries({'Pieces for review':'41','Maximum pieces in scope':'40','Valid through (Bangladesh date)':'2099-12-31','Practice approver reference':'Practice lead','Condition for review':'Navy scope only'}))await page.getByLabel(label,{exact:true}).fill(value);
   const review=page.getByRole('button',{name:'Review readiness'});
   await review.click();assert.equal(await page.locator('#readiness').textContent(),'HOLD');
   await page.getByLabel('Pieces for review').fill('40');
   await page.getByLabel('Valid through (Bangladesh date)').fill('2000-01-01');
   await review.click();assert.equal(await page.locator('#readiness').textContent(),'HOLD');
   await page.getByLabel('Valid through (Bangladesh date)').fill('2099-12-31');
   await review.click();assert.equal(await page.locator('#readiness').textContent(),'Conditional in practice');
   await page.getByRole('button',{name:'Save minutes'}).click();
   await page.getByText('Saved version 1',{exact:true}).waitFor();
   await page.reload();
   await page.getByRole('button',{name:/Open minutes 1/}).click();
   await page.locator('#condition-summary').waitFor();
   assert.match(await page.locator('#condition-summary').textContent(),/40 pieces \(limit 40\).*2099-12-31/);
   assert.equal(await page.locator('#release').textContent(),'Not authorised');
   await page.evaluate(()=>{window.print=()=>{};});
   await page.getByRole('button',{name:'Print minutes'}).click();
   await page.locator('body[data-print-allowed=yes]').waitFor();
   const pdf=await page.pdf({format:'A4'});
   const text=execFileSync('pdftotext',['-','-'],{input:pdf,encoding:'utf8'});
   assert.match(text,/Reviewed scope: 40 pieces \(limit 40\)/);
   assert.match(text,/Not authorised/);
   await page.getByRole('button',{name:'Start amendment'}).click();
   await page.getByText(/Amending saved version 1/).waitFor();
   assert.equal(await page.locator('#condition-date').inputValue(),'');
   console.log(width+'px: limit, expiry, saved practice scope, PDF with no authority, and cleared amendment PASS');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
