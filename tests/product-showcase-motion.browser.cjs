/**
 * End-to-end compatibility proof for the existing public Showcase.
 * Run with Node and Playwright. It uses a disposable origin and no business data.
 * Covers browser video, responsive touch, races, photo fallback and an old-to-new
 * service-worker update. Touch emulation is not physical Android/iPhone testing.
 */
'use strict';
const assert=require('node:assert/strict');
const fs=require('node:fs');
const path=require('node:path');
const http=require('node:http');
const {execFileSync}=require('node:child_process');
const {chromium}=require('playwright');

class MotionBrowserProof {
  /** Own a private disposable origin, temporary browser and evidence folder. */
  constructor(){
    this.root=path.resolve(__dirname,'..'); this.cases=[];this.media=[];
    this.legacy=false;this.disableMotion=false;this.out=process.env.VESA_MOTION_EVIDENCE||'/tmp/vesa-motion-evidence';
    fs.mkdirSync(this.out,{recursive:true});
  }
  /** Serve local immutable files, supporting actual byte ranges for video requests. */
  serve(req,res){
    try {
      const route=new URL(req.url,'http://localhost').pathname;
      let p=path.resolve(this.root,'.'+route);
      if(p!==this.root&&!p.startsWith(this.root+path.sep))return res.writeHead(403).end();
      if(fs.statSync(p).isDirectory())p=path.join(p,'index.html');
      let bytes=fs.readFileSync(p);
      if(this.legacy&&route==='/service-worker.js')bytes=execFileSync('git',['show','a4263e9b0ea721d6f4b149a381c7a4d88c4b583e:service-worker.js'],{cwd:this.root});
      const type={'.html':'text/html','.css':'text/css','.js':'application/javascript','.json':'application/json','.mp4':'video/mp4','.webm':'video/webm','.webp':'image/webp','.png':'image/png','.svg':'image/svg+xml','.jpg':'image/jpeg'}[path.extname(p)]||'application/octet-stream';
      const head={'Content-Type':type,'Cache-Control':'no-store'};
      const isMotion=route.startsWith('/product-showcase/motion/');
      if(isMotion&&this.disableMotion)return res.writeHead(503,head).end();
      if(isMotion)head['Accept-Ranges']='bytes';
      if(isMotion&&req.headers.range) {
        const m=/^bytes=(\d+)-(\d*)$/.exec(req.headers.range);
        if(!m)return res.writeHead(416).end();
        const start=Number(m[1]),end=Math.min(m[2]?Number(m[2]):bytes.length-1,bytes.length-1);
        if(start>end)return res.writeHead(416).end();
        head['Content-Range']='bytes '+start+'-'+end+'/'+bytes.length;
        head['Content-Length']=end-start+1;
        this.media.push({route,range:req.headers.range,status:206,contentRange:head['Content-Range']});
        return res.writeHead(206,head).end(bytes.subarray(start,end+1));
      }
      if(isMotion)this.media.push({route,status:200});
      res.writeHead(200,head).end(bytes);
    }catch{res.writeHead(404).end();}
  }
  /** Wait for the expected ID's photo to be settled before a visitor action. */
  async ready(page,id){
    const root=page.locator('#experience[data-scene-ready=true]');
    await root.waitFor();
    await page.locator('.hero[data-id="'+id+'"] img').waitFor({state:'visible'});
    assert.equal(await page.locator('#style-id').textContent(),id);
  }
  /** Observe real decoding and playback, not just a DOM video element. */
  async active(page,id){
    const media=page.locator('#product-film video');
    await page.locator('#experience[data-product-film=playing]').waitFor();
    await media.evaluate(v=>new Promise((resolve,reject)=>{
      let t=0;const id=setInterval(()=>{if(v.currentTime>.06&&v.readyState>=2){clearInterval(id);resolve(true);}else if(++t>80){clearInterval(id);reject(new Error('Video did not advance'));}},50);
    }));
    const props=await media.evaluate(v=>({src:v.currentSrc,muted:v.muted,loop:v.loop,inline:v.playsInline}));
    assert.ok(new RegExp('/'+id+'\\.(mp4|webm)$').test(props.src)&&props.muted&&props.loop&&props.inline);
    return media;
  }
  /** Check original view, film and loop; then use a rapid choice to discard stale media. */
  async desktop(){
    const c=await this.browser.newContext({viewport:{width:1440,height:900},serviceWorkers:'block'});
    const p=await c.newPage();const errors=[],requests=[];
    p.on('pageerror',e=>errors.push(e.message));
    p.on('request',r=>{if(r.url().includes('/motion/'))requests.push(r.url());});
    try{
      await p.goto(this.base+'/product-showcase/?mode=modal&item=M01');
      await this.ready(p,'M01');assert.equal(requests.length,0);
      await p.locator('.hero').dblclick();
      assert.equal(await p.locator('#zoom-dialog,#expand-view,dialog[open]').count(),0);
      assert.equal(await p.locator('#style-id').textContent(),'M01');
      assert.equal(requests.length,0);
      await p.locator('#product-motion').click();
      let video=await this.active(p,'M01');
      await p.screenshot({path:path.join(this.out,'desktop-film.png'),fullPage:true});
      assert.equal(await p.locator('.hero img').evaluate(im=>im.complete&&getComputedStyle(im).visibility==='hidden'),true);
      await video.evaluate(v=>{v.currentTime=2.85;});
      await p.waitForFunction(()=>document.querySelector('#product-film video').currentTime<.6&&document.querySelector('#product-film video').currentTime>.02);
      await p.locator('#product-motion').click();await this.ready(p,'M01');
      assert.equal(await p.locator('#product-film video').count(),0);
      assert.equal(new Set(requests).size,1);
      const gateResolvers=[];
      await p.route('**/motion/M01.*',async r=>{await new Promise(resolve=>gateResolvers.push(resolve));await r.continue().catch(()=>{});});
      await p.locator('#product-motion').click();
      await p.locator('#experience[data-product-film=loading]').waitFor();
      await p.locator('#next').click();
      await p.waitForFunction(()=>document.querySelector('#experience')?.dataset.sceneReady==='true'&&document.querySelector('#style-id')?.textContent!=='M01');
      const next=await p.locator('#style-id').textContent();
      assert.ok(next&&next!=='M01');
      for(const release of gateResolvers)release();
      assert.equal(await p.locator('#product-film video').count(),0);
      await p.locator('#product-motion').click();await this.active(p,next);
      await p.locator('#garment-switch button:not([hidden])').first().click();
      await p.locator('#product-film video').waitFor({state:'detached'});
      assert.deepEqual(errors,[]);
      this.cases.push('desktop photo, selected film, real replay and seek, stale request cancellation, details restore');
    }finally{await c.close();}
  }
  /** Verify responsive touch, separate product-only film, resource failure and reduce preference. */
  async mobile(){
    const c=await this.browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,deviceScaleFactor:2,serviceWorkers:'block'});
    const p=await c.newPage();const errors=[];p.on('pageerror',e=>errors.push(e.message));
    try{
      await p.goto(this.base+'/product-showcase/?mode=modal&group=baby&item=K55');await this.ready(p,'K55');
      const orig=await p.locator('.hero img').getAttribute('src');
      await p.locator('.hero').tap();
      assert.equal(await p.locator('dialog[open],#product-film video').count(),0);
      await p.locator('#product-motion').tap();await this.active(p,'K55');
      await p.locator('#product-film').screenshot({path:path.join(this.out,'touch-film.png')});
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      await p.locator('#product-motion').tap();await this.ready(p,'K55');
      await p.route('**/motion/K55.*',r=>r.abort('internetdisconnected'));
      await p.locator('#product-motion').tap();
      await p.getByText('Motion unavailable. Showing the original photo.').waitFor();
      assert.equal(await p.locator('.hero img').getAttribute('src'),orig);
      assert.equal(await p.locator('#product-film video').count(),0);
      await p.emulateMedia({reducedMotion:'reduce'});
      await p.locator('#product-motion').waitFor({state:'hidden'});await this.ready(p,'K55');
      assert.equal(await p.locator('#product-film video').count(),0);
      assert.deepEqual(errors,[]);
      this.cases.push('mobile touch product-only, responsive geometry, network failure fallback, reduced motion');
    }finally{await c.close();}
  }
  /** Start with old cache policy; upgrade in-place and verify exact Range delivery and absence from CacheStorage. */
  async warm(){
    this.legacy=true;
    const c=await this.browser.newContext({viewport:{width:1024,height:840}});
    const p=await c.newPage(),errors=[];p.on('pageerror',e=>errors.push(e.message));
    try{
      await p.goto(this.base+'/product-showcase/?mode=modal&item=M01');
      await p.evaluate(async()=>{await navigator.serviceWorker.register('/service-worker.js');await navigator.serviceWorker.ready;});
      await p.waitForFunction(()=>navigator.serviceWorker.controller);
      assert.ok(await p.evaluate(()=>caches.has('vesa-v135-approved-operations')));
      this.legacy=false;
      await p.evaluate(async()=>{
        const reg=await navigator.serviceWorker.getRegistration('/');
        const swapped=new Promise(resolve=>navigator.serviceWorker.addEventListener('controllerchange',resolve,{once:true}));
        await reg.update();await swapped;
      });
      await p.waitForFunction(async()=>await caches.has('vesa-v136-showcase-motion')&&!(await caches.has('vesa-v135-approved-operations')));
      await p.reload();await this.ready(p,'M01');
      await p.locator('#product-motion').click();const media=await this.active(p,'M01');
      await media.evaluate(v=>{v.currentTime=1.6;});
      const response=await p.evaluate(async()=>{
        const r=await fetch('/product-showcase/motion/M01.mp4',{headers:{Range:'bytes=0-63'}});
        return [r.status,r.headers.get('Content-Range'),(await r.arrayBuffer()).byteLength];
      });
      assert.equal(response[0],206);assert.match(response[1],/^bytes 0-63\/\d+$/);assert.equal(response[2],64);
      assert.equal(await p.evaluate(async()=>{for(const k of await caches.keys()){const cc=await caches.open(k);if((await cc.keys()).some(r=>r.url.includes('/product-showcase/motion/')))return false;}return true;}),true);
      await p.locator('#product-motion').click();
      await p.locator('#next').click();
      await p.waitForFunction(()=>document.querySelector('#experience')?.dataset.sceneReady==='true'&&document.querySelector('#style-id')?.textContent!=='M01');
      const next=await p.locator('#style-id').textContent();
      // A never-played next clip excludes Chromium's in-process media reuse.
      this.disableMotion=true;await c.setOffline(true);
      await p.locator('#product-motion').click();
      await p.getByText('Motion unavailable. Showing the original photo.').waitFor();
      await this.ready(p,next);assert.deepEqual(errors,[]);
      this.cases.push('warm worker successfully upgraded, valid Range and Content-Range, no video cache, offline original');
    }finally{this.legacy=false;this.disableMotion=false;await c.close();}
  }
  /** Existing external homepage/iframe entry ownership remains independently testable. */
  async embedded(){
    const c=await this.browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
    const p=await c.newPage();
    try{
      await p.goto(this.base+'/#product-showcase');
      await p.locator('#product-showcase').scrollIntoViewIfNeeded();
      const f=p.frameLocator('#vesa-showcase-inline');
      await f.locator('#experience[data-scene-ready=true]').waitFor();
      await f.locator('#product-motion').tap();
      await f.locator('#experience[data-product-film=playing]').waitFor();
      await p.locator('a[data-vesa-product]').first().tap();
      await p.locator('#vesa-showcase-dialog[open]').waitFor();
      await f.locator('#product-film video').waitFor({state:'detached'});
      await p.locator('#vesa-showcase-close').tap();
      this.cases.push('homepage inline preview plays and releases on modal takeover');
    }finally{await c.close();}
  }
  /** Execute proof against a fresh static server and close every subprocess/resource. */
  async run(){
    const server=http.createServer((q,r)=>this.serve(q,r));
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    this.base='http://127.0.0.1:'+server.address().port;
    this.browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH||'/usr/bin/chromium',headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
    try{await this.desktop();await this.mobile();await this.warm();await this.embedded();}
    finally{await this.browser.close();await new Promise(resolve=>server.close(resolve));}
    console.log(JSON.stringify({verdict:'accepted',cases:this.cases,range206:this.media.filter(x=>x.status===206).length,scope:'Chromium desktop and simulated mobile'},null,2));
  }
}
new MotionBrowserProof().run().catch(e=>{console.error(e);process.exitCode=1;});
