'use strict';

/**
 * Cross-app release proof for the approved operations changes. The production
 * HTML/CSS/JS is served read-only on loopback; no mocks, external credentials,
 * shared records or write actions are used. Browser contexts own temporary
 * demo sessions. App-level workflow tests separately cover saves and reports.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const vm = require('node:vm');
const { chromium } = require('playwright');

class VesaOperationsIntegration {
  static ROOT = path.resolve(__dirname, '..');
  static HOME = {en:'Home',bn:'হোম',hi:'होम',ta:'முகப்பு',es:'Inicio'};
  static SEARCH = {
    en:['factory capacity','freight rate','PO vs packing list'],
    bn:['কারখানার উৎপাদন সক্ষমতা','মালবাহী দর','পিও ও প্যাকিং তালিকা'],
    hi:['फ़ैक्टरी क्षमता बुकिंग','माल ढुलाई दर','पीओ और पैकिंग सूची'],
    ta:['தொழிற்சாலை உற்பத்தித் திறன்','சரக்கு கட்டணம்','பேக்கிங் லிஸ்ட் ஒப்பீடு'],
    es:['capacidad de fábrica','cotización de flete','pedido y lista de empaque'],
  };
  static ASSETS = {
    'factory-capacity':['index.html','assets/capacity.css','src/domain/capacity-ledger.js',
      'src/data/capacity-store.js','src/i18n/capacity-copy.js','src/application/capacity-workspace.js','src/bootstrap.js'],
    'freight-booking':['index.html','assets/freight-booking.css','src/i18n.js','src/domain/quote-book.js',
      'src/data/local-port.js','src/reports/report-view.js','src/application/workspace.js','src/bootstrap.js'],
    'packing-container':['po-packing-check.js','po-packing-check-locale.js','po-packing-check.css'],
  };

  static read(file) { return fs.readFileSync(path.join(this.ROOT,file),'utf8'); }

  /** Verify release registration, including the full new runtime cache dependency tree. */
  static releaseSource() {
    const appSandbox={window:{}};
    vm.runInNewContext(this.read('js/app-catalogue.js'),appSandbox);
    const apps=appSandbox.window.VesaAppCatalogue.enabled();
    assert.equal(apps.length,22);
    assert.equal(new Set(apps.map(app=>app.route)).size,22);
    const workerSandbox={self:{addEventListener(){} }};
    vm.runInNewContext(this.read('service-worker.js')+'\nglobalThis.qaAssets=ASSETS;',workerSandbox);
    const rootURL='https://fixture.invalid';
    const assets=new Set(workerSandbox.qaAssets.map(asset=>new URL(asset,rootURL).href.slice(rootURL.length)));
    for(const [id,files] of Object.entries(this.ASSETS)){
      const route='/apps/'+id+'/';
      assert.equal(apps.find(app=>app.id===id)?.route,route,id+' is registered');
      for(const file of ['',...files]){
        assert.ok(fs.existsSync(path.join(this.ROOT,route+file)),route+file+' exists');
        assert.ok(assets.has(route+file),route+file+' is in the precache list');
      }
    }
    const centre=this.read('apps/index.html');
    for(const script of ['preferences','app-catalogue','vesa-app-centre']){
      const asset=[...centre.matchAll(/src="([^"]+)"/g)].map(match=>match[1].replaceAll('&amp;','&'))
        .find(src=>src.startsWith('/js/'+script+'.js?'));
      assert.ok(asset&&assets.has(asset),script+' live App Centre URL is in the precache list');
    }
  }

  /** Serve the checkout only; reject paths outside the root and on-disk misses. */
  static server() {
    const types={'.html':'text/html; charset=utf-8','.js':'application/javascript','.css':'text/css',
      '.svg':'image/svg+xml','.json':'application/json','.woff2':'font/woff2','.gif':'image/gif','.mp4':'video/mp4'};
    return http.createServer((req,res)=>{
      try{
        const pathname=decodeURIComponent(new URL(req.url,'http://localhost').pathname);
        let target=path.resolve(this.ROOT,'.'+pathname);
        if(target!==this.ROOT&&!target.startsWith(this.ROOT+path.sep))return res.writeHead(403).end();
        if(fs.statSync(target).isDirectory())target=path.join(target,'index.html');
        const info=fs.statSync(target);
        if(!info.isFile())return res.writeHead(404).end();
        res.writeHead(200,{'Content-Type':types[path.extname(target)]||'application/octet-stream',
          'Content-Length':info.size,'Cache-Control':'no-store'});
        fs.createReadStream(target).on('error',error=>res.destroy(error)).pipe(res);
      }catch{return res.writeHead(404).end();}
    });
  }

  /** Exercise a real demo login, search selection and first task step in one isolated locale. */
  static async phoneFlow(browser,base,locale,queries) {
    const context=await browser.newContext({viewport:{width:390,height:844},hasTouch:true,isMobile:true,
      reducedMotion:'reduce',serviceWorkers:'block'});
    try{
      const page=await context.newPage();
      const errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      await context.route('**/*',route=>route.request().url().startsWith(base+'/')?route.continue():route.abort());
      await page.goto(base+'/login/',{waitUntil:'domcontentloaded'});
      await page.locator('[data-pref-language]').selectOption(locale);
      await page.locator('#loginSubmit').tap();
      await page.waitForURL(url=>url.pathname==='/apps/');
      await page.locator('.app-tile a').last().waitFor();
      assert.equal(await page.locator('.app-tile').count(),22,locale+' App Centre');
      const targets=[
        ['/apps/factory-capacity/','#capacityMain [data-action="add-week"]','dialog[open] input[name="factory"]'],
        ['/apps/freight-booking/','#freightMain [data-act="create"]','#freightDialog[open] [name="title"]'],
        ['/apps/packing-container/#po-packing-check','#ppc-title',null],
      ];
      for(const [index,[destination,ready,form]] of targets.entries()){
        if(index)await page.goto(base+'/apps/',{waitUntil:'domcontentloaded'});
        await page.locator('#appSearch').fill(queries[index]);
        const tile=page.locator('.app-tile a');
        assert.equal(await tile.count(),1,locale+' '+queries[index]);
        assert.equal(await tile.getAttribute('href'),destination);
        await tile.tap();
        await page.waitForURL(base+destination);
        const control=page.locator(ready);
        await control.waitFor();
        assert.equal(await page.locator('.vesa-workspace').count(),1,locale+' single shell '+destination);
        await page.waitForFunction(({locale,label})=>document.documentElement.lang===locale&&
          document.querySelector('[data-vesa-menu="Home"]')?.textContent.trim()===label,
          {locale,label:this.HOME[locale]});
        if(form){
          await control.tap();
          await page.locator(form).waitFor({timeout:10000});
        }else{
          await page.locator('#ppc-po-file').waitFor({state:'attached'});
        }
      }
      assert.deepEqual(errors,[],locale+' has no uncaught page errors');
      console.log('VESA_OPERATIONS_TOUCH_PASS '+locale+' capacity, freight and packing comparison');
    }finally{await context.close();}
  }

  static async run() {
    this.releaseSource();
    const server=this.server();
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    const base='http://127.0.0.1:'+server.address().port;
    let browser;
    try{
      browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,
        args:['--no-sandbox','--disable-dev-shm-usage']});
      for(const [locale,queries] of Object.entries(this.SEARCH))await this.phoneFlow(browser,base,locale,queries);
      console.log('VESA_OPERATIONS_INTEGRATION_PASS 22 catalogue entries, three task destinations and five login locales.');
    }finally{await browser?.close();server.close();}
  }
}

VesaOperationsIntegration.run().catch(error=>{console.error(error);process.exitCode=1;});
