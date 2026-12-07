const assert=require('node:assert/strict');
const {chromium}=require('playwright');
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const findings=[];
  for(const width of [320,390,1440]){
   const page=await browser.newPage({viewport:{width,height:900}});
   const base='http://127.0.0.1:8778/launcher/';
   const errors=[];
   page.on('pageerror',e=>errors.push(String(e)));
   page.on('response',r=>{if(r.status()>=400)errors.push(r.status()+' '+r.url());});
   await page.goto(base);
   const cards=page.locator('#grid a');
   const hrefs=await cards.evaluateAll(links=>links.map(link=>link.href));
   assert.equal(new Set(hrefs).size,21);
   for(let i=0;i<hrefs.length;i++){
    errors.length=0;
    await cards.nth(i).click();
    const route=new URL(page.url()).pathname;
    const appLink=page.getByRole('link',{name:'App Centre',exact:true});
    const state=await page.evaluate(()=>({heading:document.querySelector('main h1')?.innerText,overflow:document.documentElement.scrollWidth-innerWidth,practice:/practice/i.test(document.querySelector('header')?.innerText??'')}));
    const back=await appLink.count();
    if(route.endsWith('/packing/')){assert.equal(new URL(page.url()).hash,'');assert.equal(await page.evaluate(()=>window.scrollY),0);}
    if(/\/(tna|ppm)\/$/.test(route))await page.getByRole('link',{name:'Open Purchase Order',exact:true}).waitFor();
    if(hrefs[i]!==page.url()||!state.heading||state.overflow||!state.practice||back!==1||errors.length) findings.push({width,route,...state,back,errors:[...errors]});
    if(back===1)await appLink.click();else await page.goto(base);
    await cards.first().waitFor();
   }
   console.log(width+'px: navigated to and returned from all 21 practice apps');
   await page.close();
  }
  assert.deepEqual(findings,[]);
 }finally{await browser.close();}
})().catch(e=>{console.error(e);process.exitCode=1});
