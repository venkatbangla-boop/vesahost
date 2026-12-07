const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [390,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});
   const errors=[];page.on('pageerror',err=>errors.push(String(err)));
   await page.goto('http://127.0.0.1:8778/ppm/');
   assert.equal(await page.getByRole('button',{name:'Review readiness'}).count(),0);
   await page.goto('http://127.0.0.1:8778/order/');
   for(const size of ['M','L'])await page.getByLabel('Factory quantity for size '+size).fill('30');
   await page.getByRole('button',{name:'Check order'}).click();
   await page.getByRole('button',{name:'Save checked copy'}).click();
   await page.getByRole('button',{name:'Open T&A draft'}).click();
   await page.getByRole('button',{name:'Build draft plan'}).click();
   await page.getByRole('button',{name:'Review PPM practice'}).click();
   await page.getByRole('button',{name:'Review readiness'}).click();
   assert.equal(await page.locator('#decision').textContent(),'GO');
   assert.equal(await page.locator('#readiness').textContent(),'HOLD');
   assert.equal(await page.locator('#release').textContent(),'Not authorised');
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   await page.screenshot({path:'ppm-'+width+'.png',fullPage:true});
   if(width===390){
    await page.evaluate(()=>{window.print=()=>{};});
    await page.getByRole('button',{name:'Print minutes'}).click();
    await page.locator('body[data-print-allowed=yes]').waitFor();
    await page.pdf({path:'ppm-practice.pdf',format:'A4'});
   }
   await page.getByRole('button',{name:'Save minutes'}).click();
   await page.getByText('Saved version 1',{exact:true}).waitFor();
   await page.reload();
   await page.getByRole('button',{name:/Open minutes 1/}).click();
   await page.getByText('Saved version 1',{exact:true}).waitFor();
   assert.equal(await page.locator('#decision').textContent(),'GO');
   assert.equal(await page.locator('#readiness').textContent(),'HOLD');
   await page.getByRole('button',{name:'Start amendment'}).click();
   await page.getByText('Amending saved version 1. Review all requirements again.',{exact:true}).waitFor();
   assert.equal(await page.getByLabel('Recorded meeting decision').inputValue(),'Not recorded');
   assert.equal(await page.getByLabel('Fabric and trims').inputValue(),'Pending');
   await page.getByLabel('Recorded meeting decision').selectOption('GO');
   for(const label of ['Approved sample','Fabric and trims','Measurements','Safety checks'])await page.getByLabel(label).selectOption('Passed in practice');
   await page.getByRole('button',{name:'Review readiness'}).click();
   assert.equal(await page.locator('#readiness').textContent(),'Ready in practice');
   assert.equal(await page.locator('#release').textContent(),'Not authorised');
   await page.getByRole('button',{name:'Save minutes'}).click();
   await page.getByText('Saved version 2',{exact:true}).waitFor();
   await page.getByRole('button',{name:/Open minutes 2/}).click();
   await page.getByText('Saved version 1',{exact:true}).waitFor();
   assert.equal(await page.locator('#readiness').textContent(),'HOLD');
   await page.evaluate(()=>{
    const key='vesa.rewrite.practice.ppm-reference.v1';
    const plan=JSON.parse(sessionStorage.getItem(key));
    sessionStorage.setItem(key,JSON.stringify({...plan,revision:'R1'}));
   });
   await page.reload();
   await page.getByText('The planning reference is out of date.').waitFor();
   assert.equal(await page.getByRole('button',{name:'Review readiness'}).count(),0);
   assert.deepEqual(errors,[]);
   console.log(width+'px: linked PO–T&A–PPM, recorded GO/current HOLD, amendment, preserved history and stale PO rejection PASS');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
