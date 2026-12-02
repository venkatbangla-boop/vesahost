'use strict';
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { execFileSync } = require('node:child_process');
const { chromium } = require('playwright');

class PpmInputProof {
  constructor(root) { this.root = root; }

  // Baseline and candidate share all resources except the edited HTML. Browser
  // state stays isolated and fixture data never enters the live application.
  serve() {
    const baseline = process.env.PPM_PROOF_BASELINE ? execFileSync('git',['show',process.env.PPM_PROOF_BASELINE+':apps/ppm/index.html'],{cwd:this.root}) : null;
    return http.createServer((req,res)=>{
      const url = new URL(req.url, 'http://127.0.0.1');
      let file = path.resolve(this.root,'.'+url.pathname);
      if(!file.startsWith(this.root+path.sep)) return res.writeHead(403).end();
      try {
        if(fs.statSync(file).isDirectory()) file=path.join(file,'index.html');
        const extensions={'.css':'text/css','.html':'text/html; charset=utf-8','.js':'application/javascript','.json':'application/json'};
        res.writeHead(200,{'Content-Type':extensions[path.extname(file)]||'application/octet-stream','Cache-Control':'no-store'});
        res.end(url.pathname==='/apps/ppm/' && url.searchParams.has('baseline') && baseline ? baseline : fs.readFileSync(file));
      } catch { res.writeHead(404).end(); }
    });
  }

  async geometry(page, variant) {
    const values = await page.locator(variant+' label').evaluateAll(nodes => nodes.filter(label => label.nextElementSibling?.matches('[data-bind^="meta."]')).map(label => ({
      words:label.textContent.trim(), binding:label.nextElementSibling.dataset.bind,
      matched:label.control===label.nextElementSibling && label.control?.labels.length===1
    })));
    return values;
  }

  async measure(browser,origin,width,locale,baseline) {
    const context=await browser.newContext({ viewport:{width,height:900},hasTouch:width<500,isMobile:width<500,serviceWorkers:'block' });
    try {
      await context.addInitScript(() => localStorage.setItem('vesa.appcentre.session.v1',JSON.stringify({
        email:'editor-qa@vesa.invalid', name:'Synthetic QA', role:'admin', userKey:'editor-qa', expiresAt:'2099-01-01T00:00:00Z'
      })));
      const page=await context.newPage(), errors=[];
      page.on('pageerror',error=>errors.push(error.message));
      await page.goto(origin+'/apps/ppm/'+(baseline?'?baseline':''),{waitUntil:'domcontentloaded'});
      await page.locator('#homeScreen [data-command=new]').click();
      await page.waitForFunction(() => typeof app!=='undefined' && !!app.record && !document.body.classList.contains('at-home'));
      if(locale!=='en') await page.evaluate(value=>app.changeLanguage(value),locale);
      const summary=await this.geometry(page,'#styleSummary'), quick=await this.geometry(page,'.quick-meta');
      assert.equal(summary.length,26); assert.equal(quick.length,4);
      assert.ok([...summary,...quick].every(field=>field.words && field.matched===!baseline));
      assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
      if(!baseline){
        const field=page.locator('#styleSummary').getByLabel(summary[0].words,{exact:true});
        assert.equal(await field.getAttribute('data-bind'),'meta.factory');
        if(await field.isVisible()){
          await page.locator('label[for=ppm-detail-factory]').click();
          assert.equal(await field.evaluate(input=>document.activeElement===input),true);
          await field.fill('Synthetic factory');
          assert.equal(await field.inputValue(),'Synthetic factory');
        }
      }
      assert.deepEqual(errors,[]);
      console.log(width,locale,baseline?'before':'after',summary.length,quick.length);
    } finally { await context.close(); }
  }

  async run() {
    const server=this.serve();
    await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
    let browser;
    try {
      browser=await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox','--disable-dev-shm-usage']});
      const origin='http://127.0.0.1:'+server.address().port;
      for(const width of [320,390,1440]) for(const locale of ['en','bn']) for(const baseline of (process.env.PPM_PROOF_BASELINE ? [true,false] : [false])) {
        await this.measure(browser,origin,width,locale,baseline);
      }
    } finally { await browser?.close(); server.close(); }
  }
}
new PpmInputProof(path.resolve(__dirname,'../../..')).run().catch(error=>{console.error(error);process.exitCode=1;});
