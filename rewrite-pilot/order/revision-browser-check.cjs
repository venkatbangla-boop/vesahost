const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [390,1440]){
   const context=await browser.newContext({viewport:{width,height:900}});
   const ppm=await context.newPage(),po=await context.newPage(),tna=await context.newPage();
   const origin='http://127.0.0.1:8778';
   await ppm.goto(origin+'/order/');
   for(const size of ['M','L'])await ppm.getByLabel('Factory quantity for size '+size).fill('30');
   await ppm.getByRole('button',{name:'Check order'}).click();
   await ppm.getByRole('button',{name:'Save checked copy'}).click();
   await ppm.getByRole('button',{name:'Open T&A draft'}).click();
   await ppm.getByRole('button',{name:'Build draft plan'}).click();
   await ppm.getByRole('button',{name:'Save plan copy'}).click();
   const payload=await ppm.evaluate(()=>sessionStorage.getItem('vesa.rewrite.practice.tna-reference.v1'));
   await tna.goto(origin+'/tna/');
   await tna.evaluate(value=>sessionStorage.setItem('vesa.rewrite.practice.tna-reference.v1',value),payload);
   await tna.reload();
   await tna.getByRole('button',{name:'Open plan copy 1'}).click();
   await tna.getByRole('button',{name:'Preview plan report'}).click();
   await ppm.getByRole('button',{name:'Review PPM practice'}).click();
   await ppm.getByRole('button',{name:'Review readiness'}).click();
   await ppm.getByRole('button',{name:'Save minutes'}).click();
   await po.goto(origin+'/order/');
   await po.getByRole('button',{name:'Review practice revision R3'}).click();
   await po.getByText('Navy · PRACTICE-01 · Buyer revision R3',{exact:true}).waitFor();
   await tna.getByText('This plan uses an earlier PO revision. Recheck the current PO before planning.',{exact:true}).waitFor();
   assert.equal(await tna.getByRole('button',{name:'Print / Save as PDF'}).count(),0);
   await ppm.getByText('This meeting uses an earlier PO revision. Recheck the current PO before review.',{exact:true}).waitFor();
   assert.equal(await ppm.getByRole('button',{name:'Print minutes'}).count(),0);
   await po.getByRole('button',{name:/Open copy 1/}).click();
   await po.getByText('Historical copy. Recheck the current revision before printing.',{exact:true}).waitFor();
   assert.equal(await po.getByRole('button',{name:'Preview factory print'}).count(),0);
   await po.getByRole('button',{name:'Check order'}).click();
   await po.getByText('Quantities match',{exact:true}).waitFor();
   await po.getByRole('button',{name:'Save checked copy'}).click();
   await po.getByRole('button',{name:'Open T&A draft'}).click();
   await po.locator('#basis').getByText('PRACTICE-01 · R3 · Practice factory · 60 pieces',{exact:true}).waitFor();
   assert.equal(await po.locator('#basis').textContent(),'PRACTICE-01 · R3 · Practice factory · 60 pieces');
   assert.equal(await po.getByRole('button',{name:'Open plan copy 1'}).count(),0);
   await po.getByRole('button',{name:'Build draft plan'}).click();
   await po.getByRole('button',{name:'Review PPM practice'}).click();
   await po.locator('#basis').getByText('PRACTICE-01 · R3 · Practice factory · 60 pieces',{exact:true}).waitFor();
   assert.equal(await po.locator('#basis').textContent(),'PRACTICE-01 · R3 · Practice factory · 60 pieces');
   assert.equal(await po.getByRole('button',{name:/Open minutes/}).count(),0);
   console.log(width+'px: R2 preserved in history, R3 explicit, stale tabs block print and current handoff PASS');
   await context.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
