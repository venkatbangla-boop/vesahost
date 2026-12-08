const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const {createHash}=require('node:crypto');
const {chromium}=require('playwright');
const preview=new URL(process.env.VESA_BASE_URL+'/');
const other=new URL(process.env.VESA_ISOLATION_CONTROL_URL);
const root=process.env.VESA_ARTIFACT_ROOT;
const fixtures=['index.html','launcher/index.html','order/index.html','order/manual.html','tna/index.html','ppm/index.html','packing/checked.html','shipment/checked.html','inspection/checked.html','capacity/checked.html','production/checked.html','materials/checked.html','sampling/checked.html','tech/checked.html','costing/checked.html','supplier/checked.html','development/checked.html','artwork/checked.html','vendor/checked.html','freight/checked.html','payment/checked.html','claims/checked.html','crm/checked.html','chess/index.html'];
assert.notEqual(preview.origin,other.origin,'Use a distinct preview origin');
const manifest=JSON.parse(fs.readFileSync(path.join(root,'build-manifest.json'),'utf8'));
const names=Object.keys(manifest.files);
for(const file of names){
 if(file!=='.nojekyll')assert.match(file,/^(index\.html|(launcher|order|tna|ppm|packing|shipment|inspection|capacity|production|materials|sampling|tech|costing|supplier|development|artwork|vendor|freight|payment|claims|crm|chess|workbook)\/[a-zA-Z0-9._-]+)$/);
 const bytes=fs.readFileSync(path.join(root,file));
 assert.equal(createHash('sha256').update(bytes).digest('hex'),manifest.files[file]);
 assert.doesNotMatch(bytes.toString('utf8'),/serviceWorker\s*\.\s*register|https?:\/\/vesaent\.com|(?:href|src)\s*=\s*["']\/(?!\/)/i);
}
for(const item of fixtures)assert.ok(names.includes(item),item);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
 try{
  for(const width of [320,390,844,1440]){
   const cx=await browser.newContext({viewport:{width,height:850}});
   const control=await cx.newPage(), page=await cx.newPage(), blocked=[],failed=[];
   page.on('response',response=>{if(response.status()>=400)failed.push(response.url());});
   page.on('pageerror',error=>failed.push(error.message));
   await control.goto(other.href);
   await control.evaluate(()=>{localStorage.setItem('separate-origin-marker','unchanged');sessionStorage.setItem('separate-origin-session','unchanged');});
   await page.route('**/*',route=>{const url=new URL(route.request().url());if(url.origin!==preview.origin||!url.pathname.startsWith(preview.pathname)){blocked.push(url.href);return route.abort();}return route.continue();});
   for(const f of fixtures){
    const u=new URL(f,preview);assert.equal((await page.goto(u.href)).status(),200);
    for(const href of await page.locator('main a[href]').evaluateAll(els=>els.map(a=>a.href))){
     const target=new URL(href);
     assert.equal(target.origin,preview.origin);assert.ok(target.pathname.startsWith(preview.pathname),href);
    }
   }
   assert.equal(await page.evaluate(()=>localStorage.getItem('separate-origin-marker')),null);
   assert.equal(await page.evaluate(()=>sessionStorage.getItem('separate-origin-session')),null);
   assert.equal(await page.evaluate(async()=>navigator.serviceWorker?(await navigator.serviceWorker.getRegistrations()).length:0),0);
   await page.evaluate(()=>localStorage.setItem('preview-only-marker','preview'));
   await control.reload();
   assert.deepEqual(await control.evaluate(()=>[localStorage.getItem('preview-only-marker'),localStorage.getItem('separate-origin-marker'),sessionStorage.getItem('separate-origin-session')]),[null,'unchanged','unchanged']);
   assert.deepEqual(blocked,[]);assert.deepEqual(failed,[]);await cx.close();
   console.log(width+': '+fixtures.length+' nested entry points stay inside the artifact; separate-origin records unchanged; no service worker');
  }
 }finally{await browser.close();}
})().catch(error=>{console.error(error);process.exitCode=1;});
