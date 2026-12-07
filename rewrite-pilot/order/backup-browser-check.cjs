const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [390,1440]){
   const base='http://127.0.0.1:8778/order/', page=await browser.newPage({viewport:{width,height:900}});
   await page.goto(base);
   for(const size of ['M','L'])await page.getByLabel('Factory quantity for size '+size).fill('30');
   await page.getByRole('button',{name:'Check order'}).click();
   await page.getByRole('button',{name:'Save checked copy'}).click();
   const [download]=await Promise.all([page.waitForEvent('download'),page.getByRole('button',{name:'Download saved copy 1'}).click()]);
   const path=await download.path();
   const copy=await browser.newPage({viewport:{width,height:900}});await copy.goto(base);
   await copy.getByRole('button',{name:'Review practice revision R3'}).click();
   await copy.locator('#active-version').getByText(/revision R3/).waitFor();
   await copy.getByText('Open saved practice copy',{exact:true}).click();
   await copy.getByLabel('Choose saved PO copy').setInputFiles({name:'saved.vesapo',mimeType:'application/octet-stream',buffer:require('node:fs').readFileSync(path)});
   await copy.getByText(/Historical copy. Cannot print/).waitFor();
   assert.equal(await copy.getByRole('button',{name:/Open copy 1/}).count(),0);
   await copy.getByRole('button',{name:'Restore saved copy'}).click();
   await copy.getByRole('button',{name:/Open copy 1/}).click();
   assert.equal(await copy.getByRole('button',{name:'Preview factory print'}).isVisible(),false);
   assert.equal(await copy.getByRole('button',{name:'Open T&A draft'}).isVisible(),false);
   assert.equal(await copy.locator('#source-revision').textContent(),'R2');
   assert.equal(await copy.evaluate(()=>document.documentElement.scrollWidth),width);
   console.log(width+'px: actual PO backup downloaded, separate profile restored R2 as historical under R3 with no print/handoff');
   await copy.close();await page.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
