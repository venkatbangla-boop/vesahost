const assert=require('node:assert/strict');
const {readFile}=require('node:fs/promises');
const {createHash}=require('node:crypto');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const legacyDir=process.env.VESA_LEGACY_ROOT;
const known={
 ...require("./launcher-legacy-images.json"),
 'apps/index.html':'dd069e8ba19c47b793dc309f36f39ae250112bd5',
 'css/vesa-workspace.css':'b4dde0c96975811ff2349adccbdcaf2126c18bff',
 'css/vesa-app-centre.css':'833c1a53b7234b8af820533095a8738d62ebcd19',
 'js/preferences.js':'637755cbeb36a7fc65cbb6ad327f23f2a0161a2c',
 'js/auth.js':'95b8976c55f8b540fa2e27026d62af28d2f9bbb9',
 'js/vesa-workspace-shell.js':'2c702a7b2b93d04b524902abb5eb073aff86fd74',
 'js/app-catalogue.js':'34a9c27f1319b9e2e7031d0c5fb8eb8760ed4741',
 'js/vesa-app-centre.js':'6df0dd6fbd42e982e8a77cff5bc88deb8a230069'
};

const types={'.js':'text/javascript','.mjs':'text/javascript','.css':'text/css','.html':'text/html','.png':'image/png','.webp':'image/webp'};
const asset=(name,body)=>({body,contentType:types[path.extname(name)]||'application/octet-stream',headers:{'Cache-Control':'no-store'}});
(async()=>{
 assert.ok(legacyDir,'Set VESA_LEGACY_ROOT to the pinned launcher files.');
 const baseline={};
 for(const [name,hash] of Object.entries(known)){
  const bytes=await readFile(path.join(legacyDir,name));
  assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),hash,name);
  baseline[name]=bytes;
 }
 let activate=false;
 const missing=[];
 const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://127.0.0.1');
  if(url.pathname==='/apps/'&&activate){res.writeHead(302,{Location:'/rewrite-pilot/launcher/','Cache-Control':'no-store'});res.end();return;}
  if(url.pathname==='/favicon.ico'){res.writeHead(204);res.end();return;}
  const file=url.pathname.endsWith('/')?url.pathname.slice(1)+'index.html':url.pathname.slice(1);
  let data=baseline[file];
  if(!data&&file.startsWith('rewrite-pilot/')&&!file.includes('..')){
   try{data=await readFile(path.resolve(__dirname,'..',file.slice('rewrite-pilot/'.length)));}catch{}
  }
  if(!data){missing.push(file);res.writeHead(404);res.end();return;}
  res.writeHead(200,{'Content-Type':asset(file,data).contentType,'Cache-Control':'no-store'});res.end(data);
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const width of [390,1440]){
   const ctx=await browser.newContext({viewport:{width,height:900},serviceWorkers:'block'});
   activate=false;missing.length=0;const errors=[];
   await ctx.route('**/*',route=>new URL(route.request().url()).origin===origin?route.continue():route.abort());
   const page=await ctx.newPage();page.on('pageerror',e=>errors.push(e.message));
   const assertLegacy=async()=>{
    await page.goto(origin+'/apps/');
    await page.locator('#appCatalogue article').first().waitFor();
    assert.equal(await page.locator('#appCatalogue article').count(),21);
    assert.equal(await page.locator('#appCatalogue a[href*="/admin/"],#appCatalogue a[href*="commission"]').count(),0);
    assert.equal(new URL(page.url()).pathname,'/apps/');
   };
   await assertLegacy();
   await page.evaluate(()=>localStorage.setItem('vesa.tna360.records.synthetic-owner','synthetic-record'));
   activate=true;
   await page.goto(origin+'/apps/');
   await page.locator('#grid a').first().waitFor();
   assert.equal(await page.locator('#grid a').count(),21);
   assert.equal(new URL(page.url()).pathname,'/rewrite-pilot/launcher/');
   await page.getByRole('link',{name:/Purchase Order/}).click();
   await page.getByRole('heading',{name:'Check a purchase order'}).waitFor();
   activate=false;
   await assertLegacy();
   assert.equal(await page.evaluate(()=>localStorage.getItem('vesa.tna360.records.synthetic-owner')),'synthetic-record');
   assert.deepEqual(errors,[]);assert.deepEqual(missing,[]);
   console.log(width+'px: pinned launcher → isolated candidate → pinned launcher; 21 visible and synthetic storage retained');
   await ctx.close();
  }
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1});
