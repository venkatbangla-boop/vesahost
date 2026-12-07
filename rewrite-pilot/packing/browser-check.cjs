const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});
   await page.goto('http://127.0.0.1:8778/packing/#po-packing-check');
   await page.getByRole('button',{name:'Check packing'}).click();
   await page.getByText('Size M · +5 pieces',{exact:true}).waitFor();
   await page.getByText('Size L · -5 pieces',{exact:true}).waitFor();
   await page.getByText('Unknown · 66 kg known · 1 carton weight missing',{exact:true}).waitFor();
   await page.getByText('0.504 m³ · Within volume limit',{exact:true}).waitFor();
   await page.getByLabel('Last carton weight (kg)').fill('4.5');
   await page.getByLabel('Door width (cm)').fill('39');
   await page.getByRole('button',{name:'Check packing'}).click();
   await page.getByText('Over limit · 70.5 kg known',{exact:true}).waitFor();
   await page.getByText('Does not fit upright',{exact:true}).waitFor();
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   if(width===390)await page.pdf({path:'packing-practice.pdf',format:'A4'});
   console.log(width+'px: mismatch, unknown and overweight payload, independent upright door check PASS');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
