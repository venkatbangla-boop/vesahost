const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for (const width of [320,390,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});
   const errors=[];page.on('pageerror',err=>errors.push(String(err)));
   await page.goto('http://127.0.0.1:8778/order/');
   await page.getByRole('button',{name:'Check order'}).click();
   await page.getByText('M · +5 pieces',{exact:false}).waitFor();
   await page.getByText('L · -5 pieces',{exact:false}).waitFor();
   assert.equal(await page.getByRole('button',{name:'Preview factory print'}).count(),0);
   await page.getByRole('button',{name:'Save checked copy'}).click();
   await page.getByLabel('Factory quantity for size M').fill('30');
   await page.getByLabel('Factory quantity for size L').fill('30');
   await page.getByRole('button',{name:'Check order'}).click();
   await page.getByText('Quantities match',{exact:true}).waitFor();
   await page.getByText('Out of date or different scope',{exact:true}).waitFor();
   await page.getByRole('button',{name:'Preview factory print'}).click();
   assert.equal(await page.locator('#report tbody tr').count(),2);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   if(width===390||width===1440) await page.screenshot({path:'po-'+width+'.png',fullPage:true});
   if(width===390){
    await page.evaluate(()=>{window.print=()=>{document.body.dataset.printInvoked='yes';};});
    await page.getByRole('button',{name:'Print / Save as PDF'}).click();
    assert.equal(await page.locator('body').getAttribute('data-print-invoked'),'yes');
    await page.pdf({path:'factory-practice.pdf',format:'A4'});
    const downloading=page.waitForEvent('download');
    await page.getByRole('button',{name:'Download factory Excel'}).click();
    const download=await downloading;
    assert.equal(download.suggestedFilename(),'PRACTICE-01-R2-factory-quantities.xlsx');
    await download.saveAs('factory-practice.xlsx');
   }
   await page.reload();
   await page.getByRole('button',{name:/Open copy 1/}).click();
   await page.getByText('M · +5 pieces',{exact:false}).waitFor();
   if(width===390){
    await page.evaluate(()=>{
     const key='vesa.rewrite.practice.po.v1';
     const copies=JSON.parse(localStorage.getItem(key));
     localStorage.setItem(key,JSON.stringify([...copies,{...copies[0],revision:'R1',draft:copies[0].original}]));
    });
    await page.reload();
    await page.getByRole('button',{name:/Open copy 2/}).click();
    await page.getByText('Historical copy. Recheck the current revision before printing.').waitFor();
    assert.equal(await page.getByRole('button',{name:'Preview factory print'}).count(),0);
   }
   assert.deepEqual(errors,[]);
   console.log(width+'px: mismatch, save/reopen, corrected quantities, preview and no overflow PASS');
   await page.close();
  }
 } finally {await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
