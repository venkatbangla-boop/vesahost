const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});
   await page.goto('http://127.0.0.1:8778/launcher/');
   await page.getByLabel('Search apps').fill('fabric supplier compare');
   await page.getByRole('link',{name:/Fabric Supplier Compare/}).click();
   await page.getByRole('button',{name:'Compare quotes'}).click();
   await page.getByText('Not comparable',{exact:true}).waitFor();
   assert.doesNotMatch(await page.locator('#quotes').textContent(),/more on this basis/);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   if(width===390)await page.pdf({path:'supplier-practice.pdf',format:'A4'});
   await page.getByLabel('Quote B difference').selectOption('Same basis');
   await page.getByRole('button',{name:'Compare quotes'}).click();
   await page.getByText('Comparable on listed basis',{exact:true}).waitFor();
   assert.match(await page.locator('#quotes').textContent(),/EUR 0.1000 more/);
   await page.getByLabel('Quote B difference').selectOption('Charges unknown');
   await page.getByRole('button',{name:'Compare quotes'}).click();
   await page.getByText('Not comparable',{exact:true}).waitFor();
   console.log(width+'px: mixed currency, comparable basis and missing charges PASS');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
