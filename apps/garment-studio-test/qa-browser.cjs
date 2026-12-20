/* Local-development smoke/regression test; sample data only. */
const {chromium}=require('playwright'), assert=require('node:assert/strict');
const base=process.env.VESA_PREVIEW_URL||'http://127.0.0.1:4173/apps/garment-studio-test/';
(async()=>{const browser=await chromium.launch({executablePath:process.env.CHROMIUM||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage','--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});let report=[];
try{
 for(const width of [320,360,390,768,820,900,1024,1280,1440]){
  const context=await browser.newContext({viewport:{width,height:width<600?780:940},deviceScaleFactor:1,isMobile:width<600,hasTouch:width<820});
  const page=await context.newPage();let errors=[];page.on('pageerror',e=>errors.push(String(e)));page.on('console',m=>{if(m.type()==='error'&&!/favicon|Failed to load resource/.test(m.text()))errors.push(m.text())});
  await page.goto(base,{waitUntil:'domcontentloaded',timeout:30000});
  await page.waitForFunction(()=>document.getElementById('modelSource')?.textContent.includes('triangles'),null,{timeout:30000});
  let dom=await page.evaluate(()=>({w:document.documentElement.clientWidth,sw:document.documentElement.scrollWidth,header:document.querySelectorAll('.vesa-workspace').length,logo:document.querySelectorAll('.vesa-workspace__brand img').length,styles:document.querySelectorAll('.style-card').length,webgl:!!document.getElementById('preview').getContext('webgl'),offenders:[...document.querySelectorAll('body *')].filter(e=>e.getBoundingClientRect().right>document.documentElement.clientWidth+2&&getComputedStyle(e).position!=='fixed'&&e.getBoundingClientRect().width>1&&getComputedStyle(e).display!=='none').slice(0,8).map(e=>[e.tagName,e.className,e.id,Math.round(e.getBoundingClientRect().right)])}));
  await page.screenshot({path:'/tmp/vesa-studio-'+width+'.png',fullPage:false});
  report.push({width,dom,errors});
  assert.equal(dom.header,1);assert.equal(dom.logo,1);assert.equal(dom.styles,30);
  if(width<=900){await page.locator('[data-vesa-mobile-menu]').click();assert.equal(await page.locator('[data-vesa-workspace]').getAttribute('data-menu-open'),'true');await page.locator('[data-vesa-menu="File"]').click();assert(await page.locator('#exportDialog').isVisible());await page.locator('#exportDialog [aria-label="Close"]').click();}
  await context.close();
 }
 console.log(JSON.stringify(report,null,2));
 const bad=report.filter(x=>x.dom.sw>x.dom.w+2||x.errors.length);if(bad.length){console.error('LAYOUT_OR_RUNTIME_FAILURE',bad.map(x=>x.width));process.exitCode=1}else console.log('ALL_VIEWPORTS_PASS');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exit(1)})
