const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const [width,columns] of [[320,3],[390,3],[650,4],[1440,6]]){
   const page=await browser.newPage({viewport:{width,height:900}});
   const errors=[];page.on('pageerror',e=>errors.push(String(e)));
   await page.goto('http://127.0.0.1:8778/launcher/');
   assert.equal(await page.locator('#grid li').count(),21);
   assert.equal(await page.locator('#grid a').count(),20);
   assert.equal(await page.locator('#grid').evaluate(e=>getComputedStyle(e).gridTemplateColumns.split(' ').length),columns);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   if(width===390||width===1440)await page.screenshot({path:'launcher-'+width+'.png',fullPage:true});
   await page.getByLabel('Search apps').fill('PO vs packing list');
   assert.equal(await page.locator('#grid li').count(),1);
   await page.getByRole('link',{name:/Packing & Container/}).click();
   await page.getByRole('heading',{name:'PO vs Packing List Check'}).waitFor();
   await page.goBack();
   assert.equal(await page.getByLabel('Search apps').inputValue(),'PO vs packing list');
   await page.getByLabel('Search apps').fill('no valid term');
   await page.getByText('No apps match this search.').waitFor();
   await page.getByRole('button',{name:'Clear search'}).click();
   await page.getByRole('button',{name:'Orders',exact:true}).click();
   await page.getByLabel('Search apps').fill('purchase order');
   await page.getByRole('link',{name:/Purchase Order/}).click();
   await page.getByRole('heading',{name:'Check a purchase order'}).waitFor();
   await page.getByRole('link',{name:'App Centre'}).click();
   assert.equal(await page.getByLabel('Search apps').inputValue(),'purchase order');
   assert.equal(await page.getByRole('button',{name:'Orders',exact:true}).getAttribute('aria-pressed'),'true');
   await page.getByRole('button',{name:'Settings'}).click();
   await page.getByLabel('Language').selectOption('ta');
   await page.getByLabel('தோற்றம்').selectOption('dark');
   await page.getByRole('button',{name:'முடிந்தது'}).click();
   await page.getByLabel('செயலிகளைத் தேடுங்கள்').fill('ஆர்டர் தேதிகள்');
   assert.equal(await page.locator('#grid li').count(),1);
   assert.equal(await page.locator('#grid a').getAttribute('href'),'./../tna/');
   await page.reload();
   assert.equal(await page.locator('html').getAttribute('lang'),'ta');
   assert.equal(await page.locator('html').getAttribute('data-theme'),'dark');
   await page.locator('#grid a').click();
   await page.goBack();
   assert.equal(await page.getByLabel('செயலிகளைத் தேடுங்கள்').inputValue(),'ஆர்டர் தேதிகள்');
   assert.deepEqual(errors,[]);console.log(width+'px: '+columns+' columns, 21 tiles, search, settings, and Back PASS');
   await page.close();
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
