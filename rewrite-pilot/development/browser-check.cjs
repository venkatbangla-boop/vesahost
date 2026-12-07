const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});
   await page.goto('http://127.0.0.1:8778/launcher/');
   await page.getByLabel('Search apps').fill('product development');
   await page.getByRole('link',{name:/Product Development/}).click();
   await page.getByText('Look at original board',{exact:true}).click();
   await page.getByText('Example label: OLD-BRAND-ONLY-MARKER',{exact:true}).waitFor();
   await page.getByRole('button',{name:'Preview share copy'}).click();
   assert.match(await page.locator('#report').textContent(),/Cotton jersey/);
   assert.doesNotMatch(await page.locator('#report').textContent(),/OLD-BRAND|Classic crew tee|Buyer A/);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   if(width===390)await page.pdf({path:'development-practice.pdf',format:'A4'});
   await page.getByLabel('Reuse silhouette:',{exact:false}).check();
   await page.getByRole('button',{name:'Preview share copy'}).click();
   assert.match(await page.locator('#report').textContent(),/Classic crew tee/);
   assert.equal(await page.locator('#approval').textContent(),'Pending new buyer review');
   console.log(width+'px: selected generic details, original retained and separate recipient report PASS');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
