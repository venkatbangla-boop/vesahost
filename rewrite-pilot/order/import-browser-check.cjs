const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [390,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});
   await page.goto('http://127.0.0.1:8778/order/');
   await page.getByText('Open practice Excel',{exact:true}).click();
   await page.getByLabel('Choose a practice workbook').setInputFiles('wrong-revision.xlsx');
   await page.getByText('The workbook is for a different PO or revision.').waitFor();
   assert.equal(await page.getByRole('button',{name:'Use imported quantities'}).count(),0);
   await page.getByLabel('Choose a practice workbook').setInputFiles('formula-import.xlsx');
   await page.getByText('Use values, not formulas, in the quantity table.').waitFor();
   await page.getByLabel('Choose a practice workbook').setInputFiles('hidden-import.xlsx');
   await page.getByText('Use one visible worksheet.').waitFor();
   await page.getByLabel('Choose a practice workbook').setInputFiles('ratio-only-import.xlsx');
   await page.getByText(/Size order needed.*Nothing was imported/).waitFor();
   assert.equal(await page.getByRole('button',{name:'Use imported quantities'}).count(),0);
   assert.equal(await page.getByLabel('Factory quantity for size M').inputValue(),'35');
   await page.getByLabel('Choose a practice workbook').setInputFiles('correct-import.xlsx');
   await page.getByText('Review PRACTICE-01 · R2 · M 30 / L 30. Nothing has changed yet.').waitFor();
   assert.equal(await page.getByLabel('Factory quantity for size M').inputValue(),'35');
   await page.getByRole('button',{name:'Use imported quantities'}).click();
   assert.equal(await page.getByLabel('Factory quantity for size M').inputValue(),'30');
   assert.equal(await page.getByRole('button',{name:'Preview factory print'}).count(),0);
   await page.getByRole('button',{name:'Check order'}).click();
   await page.getByText('Quantities match',{exact:true}).waitFor();
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   console.log(width+'px: ZIP-compressed workbook read locally; confirmation, formula, scope and hidden sheet gates PASS');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
