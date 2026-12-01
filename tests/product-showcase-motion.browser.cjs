/** Verify inline transparent pose playback and navigation against a disposable origin. */
'use strict';
const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),http=require('node:http');
const {chromium}=require('playwright');

class AlphaBrowserProof {
  /** Bind the repository fixture, catalogue coverage and optional pilot mode. */
  constructor() {
    this.root=path.resolve(__dirname,'..');
    this.records=JSON.parse(fs.readFileSync(path.join(this.root,'product-showcase/catalogue.json')));
    this.out=process.env.VESA_MOTION_EVIDENCE||'/tmp/vesa-alpha-proof';
    fs.mkdirSync(this.out,{recursive:true});
  }
  /** Serve immutable candidates with media types and no cache masking. */
  serve(req,res) {
    let f=path.resolve(this.root,'.'+new URL(req.url,'http://127.0.0.1').pathname);
    if(!f.startsWith(this.root+path.sep)&&f!==this.root)return res.writeHead(403).end();
    try{
      if(fs.statSync(f).isDirectory())f=path.join(f,'index.html');
      const mime={'.html':'text/html','.js':'application/javascript','.css':'text/css','.webp':'image/webp','.png':'image/png','.json':'application/json','.svg':'image/svg+xml'};
      res.writeHead(200,{'Content-Type':mime[path.extname(f)]||'application/octet-stream','Cache-Control':'no-store'});
      res.end(fs.readFileSync(f));
    }catch{res.writeHead(404).end();}
  }
  /** Assert a genuine single-slot replacement, with no opaque clip or hidden still layered over it. */
  async loaded(p,id) {
    const el=p.locator('.cast.active .hero[data-id="'+id+'"] > img.product-motion-image');
    await el.waitFor({timeout:13000});
    assert.equal(await p.locator('.cast.active .hero > *').count(),1);
    assert.equal(await p.locator('#product-film,#product-motion,.cast.active .hero video').count(),0);
    assert.equal(await el.evaluate(i=>i.complete&&i.naturalWidth===432&&getComputedStyle(i).backgroundColor==='rgba(0, 0, 0, 0)'),true);
    assert.equal(new URL(await el.getAttribute('src'),this.base).pathname,'/product-showcase/alpha-motion/'+id+'.webp');
    return el;
  }
  /** Capture visible motion and verify desktop/phone layout, still fallback and controls. */
  async pilot(mobile) {
    const ctx=await this.browser.newContext({viewport:mobile?{width:390,height:844}:{width:1440,height:900},isMobile:mobile,hasTouch:mobile,serviceWorkers:'block'});
    const p=await ctx.newPage(),errors=[];
    p.on('pageerror',e=>errors.push(e.message));
    try{
      await p.goto(this.base+'/product-showcase/?mode=modal&item=K14');
      const image=await this.loaded(p,'K14');
      const {height,width}=await image.boundingBox();
      assert.ok(height>=(mobile?403:540)&&width>0,{height,width});
      assert.equal(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),true);
      await p.screenshot({path:path.join(this.out,mobile?'phone.png':'desktop.png'),fullPage:true});
      const first=await image.screenshot();
      let changed=false;
      for(let i=0;i<9&&!changed;i++){
        await p.waitForTimeout(178);
        const next=await image.screenshot();
        changed=!first.equals(next);
      }
      assert.equal(changed,true,'decoded animated image should visibly change');
      const act=async l=>mobile?l.tap():l.click();
      await act(p.locator('#play'));
      const still=p.locator('.cast.active .hero > img:not(.product-motion-image)');
      await still.waitFor();
      const original=await still.getAttribute('src');assert.ok(original.endsWith('/K14.webp')&&!original.includes('/alpha-motion/'));
      await act(p.locator('#play'));
      await this.loaded(p,'K14');
      await p.emulateMedia({reducedMotion:'reduce'});await still.waitFor();
      assert.equal(await still.getAttribute('src'),original);
      assert.deepEqual(errors,[]);
      console.log(mobile?'phone pilot passed':'desktop pilot passed',{height,width});
    }finally{await ctx.close();}
  }
  /** On a slow mobile connection, the selected product never flashes its still first. */
  async slowFirst() {
    const ctx=await this.browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
    const p=await ctx.newPage();
    try{
      await p.addInitScript(()=>{
        window.heroMedia=[];
        new MutationObserver(()=>{
          const img=document.querySelector('.cast.active .hero > img');
          if(img&&img.src!==window.heroMedia.at(-1))window.heroMedia.push(img.src);
        }).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['src','class']});
      });
      let release;
      await p.route('**/alpha-motion/K14.webp',r=>new Promise(resolve=>{
        release=()=>{r.continue().finally(resolve);};
      }));
      await p.goto(this.base+'/product-showcase/?mode=modal&item=K14',{waitUntil:'domcontentloaded'});
      await p.waitForFunction(()=>document.querySelector('#style-id')?.textContent==='K14');
      assert.equal(await p.locator('.cast.active .hero img').count(),0,'do not paint a still while the motion is loading');
      await p.waitForTimeout(1550);
      assert.equal(await p.locator('.cast.active .hero img').count(),0,'slow motion must not cause a flash of the old photo');
      assert.equal(typeof release,'function');release();
      const motion=await this.loaded(p,'K14');
      const before=await motion.boundingBox();
      await p.waitForTimeout(1100);
      const after=await motion.boundingBox();
      assert.equal(before.height,after.height);
      assert.equal(before.width,after.width);
      assert.ok(before.height>465,before.height);
      const visible=await motion.evaluate(img=>{
        const c=document.createElement('canvas');c.width=img.naturalWidth;c.height=img.naturalHeight;
        const context=c.getContext('2d');context.drawImage(img,0,0);
        const pixels=context.getImageData(0,0,c.width,c.height).data;
        let min=c.height,max=0;
        for(let y=0;y<c.height;y++)for(let x=0;x<c.width;x++)if(pixels[(y*c.width+x)*4+3]>=105){min=Math.min(min,y);max=Math.max(max,y);}
        const slot=img.getBoundingClientRect();
        const factor=Math.min(slot.width/c.width,slot.height/c.height);
        return {height:(max-min+1)*factor,top:slot.bottom-c.height*factor+min*factor,bottom:slot.bottom-c.height*factor+(max+1)*factor};
      });
      assert.ok(visible.height>450&&visible.top>0&&visible.bottom<844,JSON.stringify(visible));
      assert.deepEqual(await p.evaluate(()=>window.heroMedia.map(x=>new URL(x).pathname)),['/product-showcase/alpha-motion/K14.webp']);
      await p.screenshot({path:path.join(this.out,'first-frame-motion-phone.png'),fullPage:true});
      console.log('1.55-second throttled load: motion was the first and only hero; visible model pixels',visible.height);
    }finally{await ctx.close();}
  }
  /** Verify graceful fallback with an intentionally blocked clip, then navigate using search and arrows. */
  async interactions() {
    const ctx=await this.browser.newContext({viewport:{width:390,height:844},isMobile:true,hasTouch:true,serviceWorkers:'block'});
    const p=await ctx.newPage();
    try{
      await p.route('**/alpha-motion/K14.webp',r=>r.abort());
      await p.goto(this.base+'/product-showcase/?mode=modal&item=K14');
      await p.getByText('Motion unavailable. Showing the original photo.').waitFor();
      assert.match(await p.locator('.cast.active .hero img').getAttribute('src'),/\/K14\.webp$/);
      await p.locator('#open-index').tap();
      await p.locator('#search').fill('M02');
      await p.locator('.index-item[data-id=M02]').tap();
      await this.loaded(p,'M02');
      await p.locator('#next').tap();
      const next=await p.locator('#style-id').textContent();assert.notEqual(next,'M02');
      await this.loaded(p,next);
      await p.locator('#previous').tap();
      await this.loaded(p,'M02');
      await p.locator('#garment-switch button:not([hidden])').first().tap();
      await p.locator('.cast.active .hero > img:not(.product-motion-image)').waitFor();
      await p.goto(this.base+'/#product-showcase');
      await p.locator('#product-showcase').scrollIntoViewIfNeeded();
      const frame=p.frameLocator('#vesa-showcase-inline');
      await frame.locator('.cast.active .hero > img.product-motion-image').waitFor({timeout:13000});
      console.log('fallback, search, next/previous, garment details and homepage embed passed');
    }finally{await ctx.close();}
  }
  /** Check every ID through the browser route with independent touch and desktop sessions. */
  async catalogue() {
    const ids=this.records.map(r=>r.id);assert.equal(new Set(ids).size,155);
    const results=[];
    await Promise.all(Array.from({length:5},(_,i)=>(async()=>{
      const ctx=await this.browser.newContext({viewport:i%2?{width:390,height:844}:{width:1280,height:768},serviceWorkers:'block'});
      const p=await ctx.newPage();
      try{
        for(const id of ids.filter((_,n)=>n%5===i)){
          await p.goto(this.base+'/product-showcase/?mode=modal&item='+id,{waitUntil:'domcontentloaded'});
          await this.loaded(p,id);results.push(id);
        }
      }finally{await ctx.close();}
    })()));
    assert.equal(new Set(results).size,155);
    fs.writeFileSync(path.join(this.out,'all-155.json'),JSON.stringify(results.sort(),null,2));
    console.log('155/155 played in the main image slot');
  }
  /** Run proof and tear down the browser and local server even if a check fails. */
  async run(){
    const server=http.createServer((q,r)=>this.serve(q,r));
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    this.base='http://127.0.0.1:'+server.address().port;
    try{
      this.browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
      await this.pilot(false);await this.pilot(true);await this.slowFirst();
      if(!process.env.VESA_ALPHA_PILOT){await this.interactions();await this.catalogue();}
    }finally{await this.browser?.close();await new Promise(resolve=>server.close(resolve));}
  }
}
new AlphaBrowserProof().run().catch(e=>{console.error(e);process.exitCode=1});
