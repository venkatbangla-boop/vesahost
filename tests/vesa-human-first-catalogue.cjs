'use strict';

/**
 * Verify human-first App Centre icons without changing app routes, locales,
 * synthetic-session behavior or the native task links. Serve one checkout
 * over loopback; test credentials and caches exist only inside Chromium.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const vm = require('node:vm');
const { chromium } = require('playwright');

class CatalogueVisualProof {
  static root = path.resolve(__dirname, '..');
  static session = { email:'catalogue-qa@vesa.invalid', name:'Catalogue QA',
    role:'admin', userKey:'catalogue-qa', expiresAt:'2099-01-01T00:00:00Z' };
  static read(file) { return fs.readFileSync(path.join(this.root,file),'utf8'); }

  /** Read the actual registry; it alone defines the expected link set. */
  static registry() {
    const source = {window:{}};
    vm.runInNewContext(this.read('js/app-catalogue.js'),source);
    return new Map(source.window.VesaAppCatalogue.enabled().map(app=>[app.id,app.route]));
  }

  /** Serve the existing repo read-only. Correct MIME types permit offline worker tests. */
  static serve() {
    const types={'.html':'text/html; charset=utf-8','.js':'application/javascript',
      '.css':'text/css','.json':'application/json','.svg':'image/svg+xml'};
    return http.createServer((req,res)=>{
      const name = new URL(req.url,'http://127.0.0.1').pathname;
      const file = path.resolve(this.root,'.'+name+(name.endsWith('/')?'index.html':''));
      if (!file.startsWith(this.root+path.sep)||!fs.existsSync(file)||!fs.statSync(file).isFile()){
        res.writeHead(404).end(); return;
      }
      res.setHeader('Content-Type',types[path.extname(file)]||'application/octet-stream');
      fs.createReadStream(file).pipe(res);
    });
  }

  /** Inspect all links using actual rendered bounds, distinct path shapes and accessible labels. */
  async verify(page,width,locale,{offline=false}={}) {
    const links=page.locator('.app-tile-open');
    await links.first().waitFor({timeout:10000});
    const rows=await links.evaluateAll(nodes=>nodes.map(link=>{
      const icon=link.querySelector('.app-tile-icon');
      const rect=link.getBoundingClientRect();
      return {id:link.closest('[data-app-id]').dataset.appId,href:link.getAttribute('href'),
        glyph:icon?.querySelector('path')?.getAttribute('d'),iconHidden:icon?.getAttribute('aria-hidden'),
        iconFocusable:icon?.getAttribute('focusable'),h:rect.height,
        label:link.getAttribute('aria-labelledby')?.split(' ').every(id=>document.getElementById(id)?.textContent.trim())};
    }));
    assert.equal(rows.length,this.routes.size);
    assert.equal(new Set(rows.map(row=>row.glyph)).size,this.routes.size);
    assert.equal(await page.locator('html').getAttribute('lang'),locale);
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
    for(const row of rows){
      assert.equal(row.href,this.routes.get(row.id));
      assert.ok(row.glyph && row.label && row.h >=44,row.id+' visual and accessible');
      assert.equal(row.iconHidden,'true');
      assert.equal(row.iconFocusable,'false');
    }
    if (!offline){
      const root=process.env.VESA_SCREENSHOTS;
      if(root && locale==='en'){
        fs.mkdirSync(root,{recursive:true});
        await page.screenshot({path:path.join(root,'catalogue-'+width+'.png')});
      }
      const box=await links.first().boundingBox();
      console.log('APP_CENTRE_ICON_PASS',locale,width,rows.length,'first card y=',Math.round(box.y));
    }
  }

  /** Render the same release at phone and desktop widths under all saved locale preferences. */
  async run(){
    this.routes=CatalogueVisualProof.registry();
    assert.equal(this.routes.size,22);
    const server=CatalogueVisualProof.serve();
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const url='http://127.0.0.1:'+server.address().port+'/apps/';
    const browser=await chromium.launch({executablePath:process.env.CHROMIUM_EXECUTABLE||undefined,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
    try{
      for(const lang of ['en','bn','hi','ta','es']){
        for(const width of [320,390,1440]){
          const context=await browser.newContext({viewport:{width,height:860},hasTouch:width<500,serviceWorkers:'allow'});
          try{
            await context.addInitScript(({lang,session})=>{
              localStorage.setItem('vesa.appcentre.session.v1',JSON.stringify(session));
              localStorage.setItem('vesa.app.preferences.v1',JSON.stringify({language:lang}));
            },{lang,session:CatalogueVisualProof.session});
            const page=await context.newPage();
            const errors=[];
            page.on('pageerror',e=>errors.push(e.message));
            await page.goto(url);
            await this.verify(page,width,lang);
            if(lang==='en'&&width===320){
              const paths=await page.evaluate(async ()=>{
                await navigator.serviceWorker.register('/service-worker.js',{scope:'/'});
                await navigator.serviceWorker.ready;
                const cache=await caches.open('vesa-v158-product-development-mobile');
                return (await cache.keys()).map(req=>new URL(req.url).pathname+new URL(req.url).search);
              });
              for(const name of ['/apps/','/css/vesa-app-centre.css?v=20261202-human-first-icons','/js/vesa-app-centre.js?v=20261202-human-first-icons']) assert.ok(paths.includes(name),name);
              await page.waitForFunction(()=>Boolean(navigator.serviceWorker.controller));
              await context.setOffline(true);
              await page.reload();
              await this.verify(page,width,lang,{offline:true});
              console.log('APP_CENTRE_ICON_OFFLINE_PASS');
            }
            assert.deepEqual(errors,[]);
          }finally{await context.close();}
        }
      }
    }finally{await browser.close();server.close();}
  }
}
new CatalogueVisualProof().run().catch(error=>{console.error(error);process.exitCode=1;});
