const assert=require('node:assert/strict');
const {chromium}=require('playwright');
const base=(process.env.VESA_BASE_URL||'http://127.0.0.1:8778').replace(/\/$/,'');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [320,390,1440]){
   const p=await browser.newPage({viewport:{width,height:930}});
   const failed=[];p.on('pageerror',e=>failed.push(e.message));p.on('response',r=>{if(r.status()>=400)failed.push(r.url()+' '+r.status())});
   await p.goto(base+'/');
   assert.equal(new URL(p.url()).pathname,new URL(base+'/').pathname);
   const links=p.locator('main a');assert.equal(await links.count(),3);
   const names=['Open Purchase Order','Open Time & Action','Open Pre-production Meeting'];
   const headings=['Check a purchase order','Plan an order','Check production readiness'];
   for(let i=0;i<3;i++){
    const link=p.getByRole('link',{name:names[i],exact:true});
    await link.focus();await p.keyboard.press('Enter');
    await p.getByRole('heading',{name:headings[i],exact:true}).waitFor();
    assert.equal(await p.locator('h1').count(),1);
    assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth),width);
    if(process.env.VESA_CAPTURE_ROOT)await p.screenshot({path:process.env.VESA_CAPTURE_ROOT+'/'+width+'-'+i+'.png'});
    await p.getByRole('link',{name:'App Centre',exact:true}).click();
    await p.getByRole('heading',{name:'App Centre',exact:true}).waitFor();
   }
   assert.deepEqual(failed,[]);
   console.log(width+'px: isolated three-app bundle, keyboard entry, application return and no asset failures');
   await p.close();
  }
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1;});
