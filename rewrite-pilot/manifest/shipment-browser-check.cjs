const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [390,1440]){
   const ctx=await browser.newContext({viewport:{width,height:900}});
   const page=await ctx.newPage(),next=await ctx.newPage(),root='http://127.0.0.1:8778';
   const errors=[];page.on('pageerror',e=>errors.push(e.message));
   await page.goto(root+'/packing/');
   const check=()=>page.getByRole('button',{name:'Check packing'}).click();
   const handoff=page.getByRole('button',{name:'Open packing list in Shipment'});
   await check();
   assert.equal(await handoff.isVisible(),false);
   await page.getByLabel('Size M packed').fill('30');
   await page.getByLabel('Size L packed').fill('30');
   await check();await handoff.click();
   await page.getByText(/PO R2 · Packing list 1 · 7 cartons · 60 pieces/).waitFor();
   assert.equal(await page.locator('#linked-cartons li').count(),7);
   assert.equal(await page.getByRole('button',{name:'Review shipment'}).isVisible(),false);
   assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
   await next.goto(root+'/packing/');
   await next.getByLabel('Size M packed').fill('30');
   await next.getByLabel('Size L packed').fill('30');
   await next.getByRole('button',{name:'Check packing'}).click();
   await next.getByRole('button',{name:'Open packing list in Shipment'}).click();
   await next.getByText(/Packing list 2/).waitFor();
   await page.getByText(/Packing list changed or is not available/).waitFor();
   assert.equal(await page.locator('#linked-cartons li').count(),0);
   await next.evaluate(()=>localStorage.setItem('vesa.rewrite.practice.po-revision.v1','R3'));
   await next.reload();
   await next.getByText(/Packing list changed or is not available/).waitFor();
   assert.deepEqual(errors,[]);
   console.log(width+'px: mismatched size blocked, exact seven cartons, old list and old PO withheld');
   await ctx.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
