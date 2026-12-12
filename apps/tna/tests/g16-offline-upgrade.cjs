/**
 * Offline upgrade regression for a still-open TNA tab on one local origin.
 * OLD_TNA_ROOT points at the pinned production checkout. No live data or deploy.
 */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const http=require('node:http');
const path=require('node:path');
const {chromium}=require('playwright');

class TnaOfflineUpgradeProof {
 static root=path.resolve(__dirname,'../../..');
 static oldScript='/apps/tna/src/bootstrap.js?v=0.13.3-vivid-home';
 static newScript='/apps/tna/src/bootstrap.js?v=0.13.3-compact';
 /** Read the active controller's version, not merely the registration URL. */
 static async version(page,expected){
  const deadline=Date.now()+30000;
  let actual=null;
  do{
   actual=await page.evaluate(async()=>{
    const worker=navigator.serviceWorker.controller;
    if(!worker)return null;
    return new Promise(resolve=>{
     const channel=new MessageChannel();
     const finish=value=>{clearTimeout(timer);channel.port1.close();resolve(value);};
     const timer=setTimeout(()=>finish(null),500);
     channel.port1.onmessage=event=>finish(event.data);
     worker.postMessage({type:'TNA_VERSION'},[channel.port2]);
    });
   });
   if(actual===expected)return;
   await new Promise(resolve=>setTimeout(resolve,100));
  }while(Date.now()<deadline);
  assert.equal(actual,expected,'Wait for the expected active controller, not the pending worker');
 }
 /**
  * Keep the old tab open while switching static roots, then fetch with an
  * empty HTTP cache. Known version bytes should survive; unknown queries must not.
  */
 static async run(){
  assert.ok(process.env.OLD_TNA_ROOT,'Pinned old TNA checkout is required');
  let served=path.resolve(process.env.OLD_TNA_ROOT);
  assert.notEqual(served,this.root);
  let networkAvailable=true;
  const server=http.createServer((req,res)=>{
   // Chromium context offline alone does not block every worker network request.
   if(!networkAvailable)return req.socket.destroy();
   try{
    const url=new URL(req.url,'http://local');
    const root=served;
    let file=path.resolve(root,'.'+decodeURIComponent(url.pathname));
    if(!file.startsWith(root+path.sep))return res.writeHead(403).end();
    if(fs.statSync(file).isDirectory())file=path.join(file,'index.html');
    const mime={'.js':'application/javascript','.html':'text/html','.css':'text/css','.json':'application/json'};
    res.writeHead(200,{'Content-Type':mime[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
    res.end(fs.readFileSync(file));
   }catch{return res.writeHead(404).end();}
  });
  await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
  const base='http://127.0.0.1:'+server.address().port;
  let browser;
  try{
   browser=await chromium.launch({headless:true,executablePath:process.env.CHROMIUM_PATH,args:['--no-sandbox']});
   const context=await browser.newContext({serviceWorkers:'allow',viewport:{width:390,height:844}});
   const tab=await context.newPage();
   const bytes=(page,url)=>page.evaluate(async url=>{
    try{
     const response=await fetch(url);
     return {status:response.status,body:await response.text()};
    }catch{return {status:0,body:''};}
   },url);
   await tab.goto(base+'/apps/tna/');
   await this.version(tab,'20261211-vivid-mobile');
   const old=await bytes(tab,this.oldScript);
   assert.equal(old.status,200);
   assert.equal(old.body,fs.readFileSync(path.join(served,'apps/tna/src/bootstrap.js'),'utf8'));
   served=this.root;
   await tab.evaluate(async()=>{const reg=await navigator.serviceWorker.getRegistration();await reg.update();});
   await this.version(tab,'20261212-compact');
   const cached=await tab.evaluate(async candidate=>{
    const cache=await caches.open('vesa-tna-20261212-compact');
    return !!await cache.match(candidate);
   },base+this.newScript);
   assert.equal(cached,true,'Current worker has the candidate bootstrap on disk');
   // Simulate unreachable origin without Chromium's request-level offline
   // emulation, which can fail page fetches before the controller handles them.
   networkAvailable=false;
   const current=await bytes(tab,this.newScript);
   assert.equal(current.status,200,'New controller serves current bundle offline');
   assert.equal(current.body,fs.readFileSync(path.join(this.root,'apps/tna/src/bootstrap.js'),'utf8'));
   const retained=await bytes(tab,this.oldScript);
   assert.equal(retained.status,200,'Still-open old tab can request previous exact script offline');
   assert.equal(retained.body,old.body,'Old tab gets its original bytes, not current or HTML');
   const unknown=await bytes(tab,this.oldScript+'-unknown');
   assert.equal(unknown.status,0,'Unknown query is not swept into offline routing');
   const fresh=await context.newPage();
   await fresh.goto(base+'/apps/tna/');
   await fresh.waitForFunction(()=>!!window.VesaTnaDomain&&!!window.VesaTnaStorage);
   console.log('PASS TNA old open tab and new shell after offline worker upgrade');
  }finally{
   await browser?.close();
   await new Promise(resolve=>server.close(resolve));
  }
 }
}
TnaOfflineUpgradeProof.run().catch(error=>{console.error(error);process.exitCode=1;});
