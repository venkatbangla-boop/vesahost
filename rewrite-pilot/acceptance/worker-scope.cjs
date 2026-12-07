const assert=require('node:assert/strict');
const {readFile}=require('node:fs/promises');
const {createHash}=require('node:crypto');
const path=require('node:path');
const http=require('node:http');
const {chromium}=require('playwright');
const pin={ppm:'658a553956714836e12cbc2e1b2b05427e030d22',tna:'7227ecd76348d92588c08d4e8aa42c83a3d19763'};
(async()=>{
 const root=process.env.VESA_LEGACY_ROOT;
 assert.ok(root,'Set VESA_LEGACY_ROOT to the pinned legacy worker files.');
 const workers={};
 for(const [app,hash] of Object.entries(pin)){
  const bytes=await readFile(path.join(root,'apps',app,'service-worker.js'));
  assert.equal(createHash('sha1').update('blob '+bytes.length+'\0').update(bytes).digest('hex'),hash);
  workers[app]=bytes;
 }
 let activate=false;
 const server=http.createServer(async(req,res)=>{
  const url=new URL(req.url,'http://127.0.0.1'),pathname=url.pathname;
  const worker=pathname.match(/^\/apps\/(ppm|tna)\/service-worker\.js$/);
  let body='',type='text/html';
  if(worker){body=workers[worker[1]];type='text/javascript';}
  else if(/^\/apps\/(ppm|tna)\/(index\.html)?$/.test(pathname))body='<h1>'+(activate?'New network shell':'Pinned-worker cache fixture')+'</h1>';
  else if(pathname.startsWith('/rewrite-pilot/')&&!pathname.includes('..')){
   const file=pathname.replace('/rewrite-pilot/','')+(pathname.endsWith('/')?'index.html':'');
   const ext=path.extname(file);
   type={'.css':'text/css','.mjs':'text/javascript','.html':'text/html'}[ext]||'application/octet-stream';
   try{body=await readFile(path.join(__dirname,'..',file));}catch{res.writeHead(404);res.end();return;}
  }else{
   // Static placeholders are install inputs only. This is not an end-to-end legacy workspace test.
   if(pathname.endsWith('.js'))type='text/javascript';
   if(pathname.endsWith('.css'))type='text/css';
  }
  res.writeHead(200,{'Content-Type':type,'Cache-Control':'no-store'});res.end(body);
 });
 await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
 const origin='http://127.0.0.1:'+server.address().port;
 const browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||undefined,args:['--no-sandbox']});
 try{
  for(const [app,heading] of [['ppm','Check production readiness'],['tna','Plan an order']]){
   activate=false;
   const context=await browser.newContext({viewport:{width:390,height:900}});
   const page=await context.newPage();
   await page.goto(origin+'/apps/'+app+'/');
   await page.evaluate(async app=>{
    await navigator.serviceWorker.register('/apps/'+app+'/service-worker.js',{scope:'/apps/'+app+'/',updateViaCache:'none'});
    await navigator.serviceWorker.ready;
    localStorage.setItem('vesa.practice.worker-rehearsal','original');
   },app);
   await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
   activate=true;
   const network=await context.request.get(origin+'/apps/'+app+'/');
   assert.match(await network.text(),/New network shell/);
   await page.reload();
   await page.getByRole('heading',{name:'Pinned-worker cache fixture'}).waitFor();
   await page.goto(origin+'/rewrite-pilot/'+app+'/');
   await page.getByRole('heading',{name:heading}).waitFor();
   assert.equal(await page.evaluate(()=>navigator.serviceWorker.controller),null);
   assert.equal(await page.evaluate(()=>localStorage.getItem('vesa.practice.worker-rehearsal')),'original');
   activate=false;
   await page.goto(origin+'/apps/'+app+'/');
   assert.equal(await page.evaluate(()=>Boolean(navigator.serviceWorker.controller)),true);
   await page.getByRole('heading',{name:'Pinned-worker cache fixture'}).waitFor();
   console.log(app+': exact installed old worker held legacy navigation; separate candidate path bypassed it without deleting cache or storage');
   await context.close();
  }
 }finally{await browser.close();await new Promise(resolve=>server.close(resolve));}
})().catch(e=>{console.error(e);process.exitCode=1});
