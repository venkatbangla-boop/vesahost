const assert=require('node:assert/strict');
const {readFile}=require('node:fs/promises');
const {createHash}=require('node:crypto');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const pins={'service-worker.js':'83c1a9c9377ba448c3eca26c2e144a3d1996c997','apps/tna/service-worker.js':'7227ecd76348d92588c08d4e8aa42c83a3d19763','apps/ppm/service-worker.js':'658a553956714836e12cbc2e1b2b05427e030d22'};
const marker="  const path = url.pathname;";
const policy=String.raw`
  if (path.startsWith('/rewrite-pilot/')) {
    event.respondWith(fetch(event.request,{cache:'no-store'}).catch(()=>
      new Response('Practice preview unavailable offline.',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8','Cache-Control':'no-store'}})));
    return;
  }
`;
(async()=>{
 const root=process.env.VESA_LEGACY_ROOT,files={};
 assert.ok(root,'Provide the pinned legacy workers through VESA_LEGACY_ROOT.');
 for(const [file,expected] of Object.entries(pins)){
  const bytes=await readFile(path.join(root,file));
  assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),expected);
  files['/'+file]=bytes.toString();
 }
 assert.equal(files['/service-worker.js'].split(marker).length,2);
 const candidateWorker=process.env.VESA_CANDIDATE_WORKER;
 const proposal=candidateWorker?await readFile(candidateWorker,'utf8'):files['/service-worker.js'].replace(marker,marker+policy);
 let upgraded=false,state='V1';
 const server=http.createServer(async(req,res)=>{
  const p=new URL(req.url,'http://127.0.0.1').pathname;
  if(p.startsWith('/rewrite-pilot/')&&p!=='/rewrite-pilot/probe/'){
   const name=p.slice('/rewrite-pilot/'.length)+(p.endsWith('/')?'index.html':'');
   const mime={'.html':'text/html','.mjs':'text/javascript','.css':'text/css'}[path.extname(name)];
   try{
    const body=await readFile(path.resolve(__dirname,'..',name));
    res.writeHead(200,{'Content-Type':mime??'application/octet-stream','Cache-Control':'no-store'});res.end(body);return;
   }catch{res.writeHead(404);res.end();return;}
  }
  if(p==='/rewrite-pilot/probe/'){
   res.writeHead(state==='retired'?410:200,{'Content-Type':'text/html','Cache-Control':'no-store'});
   res.end('<h1>'+ (state==='retired'?'Preview retired':'Candidate '+state) +'</h1>');return;
  }
  if(files[p]){res.writeHead(200,{'Content-Type':'text/javascript','Cache-Control':'no-store'});res.end(p==='/service-worker.js'&&upgraded?proposal:files[p]);return;}
  // Synthetic installation assets only. The worker code, scope and lifecycle are real.
  res.writeHead(200,{'Content-Type':p.endsWith('.js')?'text/javascript':'text/html'});
  res.end(p.endsWith('.js')?'':'<h1>'+ (p.startsWith('/apps/tna/')?'Old T&A fixture':p.startsWith('/apps/ppm/')?'Old PPM fixture':'Homepage fixture') +'</h1>');
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  const ctx=await browser.newContext({viewport:{width:390,height:900}}), page=await ctx.newPage();
  const candidate=origin+'/rewrite-pilot/probe/';
  const register=scope=>page.evaluate(async scope=>{
   const r=await navigator.serviceWorker.register(scope+'service-worker.js',{scope,updateViaCache:'none'});
   if(!r.active)await new Promise((resolve,reject)=>{
    const w=r.installing||r.waiting;
    const changed=()=>{if(w.state==='activated')resolve();if(w.state==='redundant')reject(Error('Install failed'));};
    w.addEventListener('statechange',changed);changed();
   });
  },scope);
  await page.goto(origin+'/');await register('/');
  for(const app of ['ppm','tna']){
   await page.goto(origin+'/apps/'+app+'/');await register('/apps/'+app+'/');
   await page.waitForFunction(app=>navigator.serviceWorker.controller?.scriptURL.endsWith('/apps/'+app+'/service-worker.js'),app);
  }
  await page.goto(candidate);await page.getByRole('heading',{name:'Candidate V1'}).waitFor();
  assert.equal(await page.evaluate(()=>new URL(navigator.serviceWorker.controller.scriptURL).pathname),'/service-worker.js');
  await page.evaluate(()=>localStorage.setItem('vesa.tna360.records.synthetic-owner','keep-original'));
  await page.waitForFunction(async url=>Boolean(await caches.match(url)),candidate);
  state='V2';assert.match(await (await ctx.request.get(candidate)).text(),/Candidate V2/);
  await page.reload();await page.getByRole('heading',{name:'Candidate V1'}).waitFor();
  state='retired';assert.equal((await ctx.request.get(candidate)).status(),410);
  await page.reload();await page.getByRole('heading',{name:'Candidate V1'}).waitFor();
  await ctx.setOffline(true);
  await page.goto(candidate+'?uncached=1');await page.getByRole('heading',{name:'Homepage fixture'}).waitFor();
  await ctx.setOffline(false);

  // Test an in-memory proof, not a change to the repository's root worker.
  upgraded=true;
  await page.evaluate(async()=>{
   const registration=await navigator.serviceWorker.getRegistration('/');
   const changed=new Promise(resolve=>navigator.serviceWorker.addEventListener('controllerchange',resolve,{once:true}));
   await registration.update();await changed;
  });
  assert.equal((await page.goto(candidate)).status(),410);
  await page.getByRole('heading',{name:'Preview retired'}).waitFor();
  state='V2';await page.reload();await page.getByRole('heading',{name:'Candidate V2'}).waitFor();
  await page.goto(origin+'/rewrite-pilot/ppm/');
  await page.getByRole('heading',{name:'Check production readiness'}).waitFor();
  await page.getByRole('link',{name:'Open Purchase Order',exact:true}).click();
  await page.getByRole('heading',{name:'Check a purchase order'}).waitFor();
  for(const size of ['M','L'])await page.getByLabel('Factory quantity for size '+size).fill('30');
  for(const name of ['Check order','Save checked copy','Open T&A draft','Build draft plan','Review PPM practice','Review readiness'])await page.getByRole('button',{name,exact:true}).click();
  await page.getByRole('heading',{name:'Practice meeting minutes'}).waitFor();
  assert.equal(await page.locator('#release').textContent(),'Not authorised');
  await page.goto(candidate);
  await ctx.setOffline(true);
  assert.equal((await page.reload()).status(),503);
  await page.getByText('Practice preview unavailable offline.').waitFor();
  await ctx.setOffline(false);
  for(const [app,label] of [['ppm','Old PPM fixture'],['tna','Old T&A fixture']]){
   await page.goto(origin+'/apps/'+app+'/');await page.getByRole('heading',{name:label}).waitFor();
   assert.equal(await page.evaluate(()=>localStorage.getItem('vesa.tna360.records.synthetic-owner')),'keep-original');
  }
  console.log('Exact root worker retained cached candidate; in-memory bypass restored update/retirement/offline response and preserved both installed app workers and synthetic record.');
  await ctx.close();
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1});
