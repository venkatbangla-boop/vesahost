'use strict';

/**
 * Independent synthetic use-case proofs for the VESA calculator. Run with
 * node apps/textile-apparel-calculator/tests/use-case-regression.cjs;
 * CHROMIUM_PATH can select an installed Chromium. Each case uses a fresh
 * 390px browser session, loopback reads only, and no production data.
 * VESA_USE_CASE_SCREENSHOTS may name a writable evidence directory.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const {chromium} = require('playwright');

const ROOT = path.resolve(__dirname, '../../..');
const ROUTE = '/apps/textile-apparel-calculator/';
const MIME = Object.freeze({'.html':'text/html', '.css':'text/css', '.js':'application/javascript',
  '.json':'application/json', '.svg':'image/svg+xml'});

/** Keep checkout reads local and release the server after the last case. */
class ReadOnlyFixtureServer {
  async start() {
    this.listener = http.createServer((request, response) => this.serve(request, response));
    await new Promise((resolve, reject) => {
      this.listener.once('error', reject);
      this.listener.listen(0, '127.0.0.1', resolve);
    });
    return 'http://127.0.0.1:' + this.listener.address().port;
  }

  /** Serve checkout assets only; unknown or invalid paths fail closed. */
  serve(request, response) {
    try {
      if (!['GET','HEAD'].includes(request.method)) return response.writeHead(405).end();
      const pathname = decodeURIComponent(new URL(request.url, 'http://loopback').pathname);
      let filename = path.resolve(ROOT, '.' + pathname);
      if (filename !== ROOT && !filename.startsWith(ROOT + path.sep)) return response.writeHead(403).end();
      if (fs.statSync(filename, {throwIfNoEntry:false})?.isDirectory()) filename=path.join(filename,'index.html');
      if (!fs.existsSync(filename)) return response.writeHead(404).end();
      const physical=fs.realpathSync(filename);
      if (!physical.startsWith(ROOT + path.sep)) return response.writeHead(403).end();
      response.writeHead(200, {'Content-Type':MIME[path.extname(physical)] || 'application/octet-stream', 'Cache-Control':'no-store'});
      return response.end(request.method==='HEAD' ? undefined : fs.readFileSync(physical));
    } catch {
      return response.writeHead(400).end();
    }
  }

  async close() {
    this.listener.closeAllConnections();
    await new Promise(resolve => this.listener.close(resolve));
  }
}

/** Run DOM-only journeys without importing implementation or making fixture defaults. */
class CommercialUseCaseProof {
  constructor(browser, origin) {
    this.browser=browser;
    this.origin=origin;
  }

  /** Isolate drafts, locale and caught runtime errors for each independent case. */
  async check(label, scenario) {
    const context=await this.browser.newContext({viewport:{width:390,height:844},serviceWorkers:'block'});
    try {
      await context.route('**/*',route=>new URL(route.request().url()).origin===this.origin
        && ['GET','HEAD'].includes(route.request().method()) ? route.continue() : route.abort());
      const page=await context.newPage(), errors=[];
      page.setDefaultTimeout(3500);
      page.on('pageerror',error=>errors.push(error.message));
      await page.goto(this.origin + ROUTE,{waitUntil:'domcontentloaded'});
      await scenario.call(this,page);
      assert.deepEqual(errors,[],'uncaught browser errors');
      console.log('PASS', label);
      return true;
    } catch (error) {
      console.error('FAIL',label,'\n',error);
      return false;
    } finally {
      await context.close();
    }
  }

  /** All inputs are typed through visible controls, including native disclosures. */
  async fill(scope, values) {
    for (const [name,value] of Object.entries(values)) {
      const input=scope.locator('[name="'+name+'"]').first();
      if (!await input.isVisible() && await input.count()) {
        const summary=input.locator('xpath=ancestor::details[1]').locator('summary');
        if (await summary.isVisible()) await summary.click();
      }
      if (await input.evaluate(element=>element.tagName==='SELECT')) await input.selectOption(String(value));
      else await input.fill(String(value));
    }
  }

  async text(scope, text) {
    await scope.getByText(text,{exact:typeof text==='string'}).first().waitFor();
  }

  async formula(page,id) {
    await page.locator('#formulaSearch').fill(String(id));
    await page.locator('[data-formula-id="'+id+'"]').click();
    return page.locator('#formulaDetails');
  }

  /** Switch through the visible known-input disclosure, not its internal select. */
  async chooseGoal(dialog,key) {
    const picker=dialog.locator('.formula-known');
    if (await picker.getAttribute('open')===null) await picker.locator('summary').click();
    await picker.locator('[data-known-goal="'+key+'"]').click();
  }

  async workflow(page,key) {
    await page.locator('[data-workflow-id="'+key+'"]').click();
    return page.locator('#quickWorkflowDialog');
  }

  async result(dialog,expected) {
    await dialog.page().waitForFunction(
      expected=>[...document.querySelectorAll('#formulaDetails [data-result-value]')]
        .some(row=>Math.abs(Number(row.dataset.resultValue)-expected)<=Math.max(1e-9,Math.abs(expected)*1e-10)),
      expected);
  }

  /** Evidence files are opt-in; a normal regression run creates no output files. */
  async screenshot(page,name) {
    const directory=process.env.VESA_USE_CASE_SCREENSHOTS;
    if (!directory) return;
    fs.mkdirSync(directory,{recursive:true});
    await page.screenshot({path:path.join(directory,name+'-390.png')});
  }

  /** Confirming a different packing basis cannot reuse the old carton data. */
  async measuredIdentity(page) {
    await this.workflow(page,'container');
    const planner=page.locator('#containerPlanner');
    await planner.locator('[data-mode="capacity"]').click();
    const input=planner.locator('#capacityPanel');
    await this.fill(input,{capacityCbm:64});
    await planner.getByRole('button',{name:'Calculate now',exact:true}).click();
    await this.text(planner.locator('#out'),/actual style or SKU/i);
    assert.equal(await planner.locator('#out .hero-number').count(),0);
    await this.fill(input,{capacityCbm:64,capacityStyle:'Polo-001',capacityPacking:'flat',capacityUnit:'pcs',
      capacityL:60,capacityW:40,capacityH:32,capacityCount:40});
    await this.text(planner.locator('#out'),'33,320 pcs');
    await this.fill(input,{capacityStyle:'Kids-002'});
    for (const field of ['capacityL','capacityW','capacityH','capacityCount']) {
      assert.equal(await input.locator('[name="'+field+'"]').inputValue(),'','style switched: '+field);
    }
    assert.equal(await planner.locator('#out .hero-number').count(),0);
    await this.screenshot(page,'carton-identity-withholds-count');
    await this.fill(input,{capacityL:60,capacityW:40,capacityH:32,capacityCount:40,capacityPacking:'set'});
    assert.equal(await input.locator('[name=capacityCount]').inputValue(),'','pack switched');
    await input.locator('[data-capacity-kind="order"]').click();
    await this.fill(input,{capacityOrder:125,capacityUnit:'sets'});
    assert.equal(await input.locator('[name=capacityOrder]').inputValue(),'','unit switched: order');
    assert.equal(await planner.locator('#out .hero-number').count(),0);
  }

  /** A carrier example, even with carton gross and stack, never approves actual loading. */
  async nonCommercialPreset(page) {
    await this.workflow(page,'container');
    const planner=page.locator('#containerPlanner'),box=planner.locator('.box').first();
    await this.fill(box,{l:60,w:40,h:32,pcs:40,gross:14,stack:8});
    await this.fill(planner.locator('#orderField'),{order:30000});
    const out=planner.locator('#out');
    await this.text(out,'0.0768 CBM per carton');
    await this.text(out,'57.6 CBM');
    assert.doesNotMatch(await out.innerText(),/\d[\d,]* pcs|container is enough|MAX PIECES PER CONTAINER/i);
    await planner.locator('#containerOptions summary').click();
    await planner.locator('[data-eq=hc]').click();
    await this.text(out,'33,920 pcs');
    assert.doesNotMatch(await out.innerText(),/1 container is enough|MAX PIECES PER CONTAINER/i);
    await this.text(out,/not confirmed for loading or booking/i);
  }

  /** An unfinished carton row cannot erase a complete sibling or claim a total. */
  async mixedCartons(page) {
    const desk=await this.workflow(page,'cartons');
    await this.fill(desk.locator('fieldset').first(),{length:60,width:40,height:30,qty:100});
    await this.text(desk.locator('.decision-summary'),'7.2 m³');
    await desk.locator('[data-decision=add]').click();
    await this.fill(desk.locator('fieldset').nth(1),{length:40,width:30});
    await this.text(desk.locator('.decision-summary'),/Measured CBM subtotal/i);
    await this.text(desk.locator('.decision-summary'),'7.2 m³');
    assert.doesNotMatch(await desk.locator('.decision-summary').innerText(),/Shipment total/i);
    await this.screenshot(page,'mixed-cartons-known-subtotal');
    await this.fill(desk.locator('fieldset').nth(1),{height:25,qty:10});
    await this.text(desk.locator('.decision-summary'),'7.5 m³');
    assert.equal(await desk.getByRole('button',{name:/Container Load/}).count(),0);
  }

  /** Strict assortments distinguish template ratios from packed cartons and approvals. */
  async assortmentAndDemo(page) {
    const desk=await this.workflow(page,'cartons');
    await desk.locator('[data-decision=example]').click();
    await this.text(desk.locator('.decision-summary'),'7.2 m³');
    await desk.getByRole('button',{name:/Container Load/}).click();
    const planner=page.locator('#containerPlanner');
    await this.text(planner.locator('#plannerInputNotice'),/Illustrative carton.*Reference only/i);
    for(const field of ['l','w','h','pcs'])assert.equal(await planner.locator('.box [name="'+field+'"]').inputValue(),'');
    await planner.locator('#plannerBack').click();
    await this.workflow(page,'cartons');
    await desk.locator('[data-decision-mode=assort]').click();
    await desk.locator('[data-decision=example]').click();
    await this.text(desk.locator('.decision-summary'),'1.08 m³');
    await this.text(desk.locator('.decision-result'),/20.*(?:unapproved|not included|pending|approval)/i);
    assert.equal(await desk.getByRole('button',{name:/Container Load/}).count(),0);
  }

  /** Direct known-input modes need no inferred shift, liquor ratio, or cone metadata. */
  async observedEfficiency(page) {
    const desk=await this.workflow(page,'sewing');
    await desk.locator('[data-decision-mode="observed-efficiency"]').click();
    await this.fill(desk,{goalActual:320,goalSmv:12,goalMinutes:4800});
    await this.text(desk.locator('.decision-summary'),'80%');
    assert.match(await desk.locator('.decision-summary').innerText(),/Observed/i);
  }

  async threadOrder(page) {
    const desk=await this.workflow(page,'thread');
    await desk.locator('[data-decision-mode="order-from-measured-thread"]').click();
    await this.fill(desk,{goalQty:1000,goalRate:3});
    await this.text(desk.locator('.decision-summary'),'3,000 m');
    assert.doesNotMatch(await desk.locator('.decision-summary').innerText(),/cones/i);
  }

  async dyeMeasuredBath(page) {
    const desk=await this.workflow(page,'dye');
    await desk.locator('[data-decision-mode="dose-bath"]').click();
    await this.fill(desk,{goalBath:800,goalDose:2});
    await this.text(desk.locator('.decision-summary'),'1,600 g');
    await this.fill(desk,{goalStockStrength:200});
    await this.text(desk.locator('.decision-result'),'8 L');
    assert.equal(await desk.locator('[name=goalRatio]').count(),0);
  }

  /** Known prep alone gives 900 kg while later outputs wait for winding inputs. */
  async fibreIntermediate(page) {
    const dialog=await this.formula(page,13);
    await this.chooseGoal(dialog,'stage-mass-balance');
    await this.fill(dialog,{raw:1000,prep:90});
    await this.result(dialog,900);
    assert.equal(await dialog.locator('[name=wind]').isEnabled(),false);
    await this.fill(dialog,{spin:80});
    await this.result(dialog,720);
    assert.equal(await dialog.locator('[name=wind]').isEnabled(),true);
    await this.fill(dialog,{wind:95});
    await this.result(dialog,684);
  }

  /** Reject defective counts above inspected; recovery returns the right rate. */
  async qualityCounts(page) {
    const dialog=await this.formula(page,73);
    await this.chooseGoal(dialog,'rate-from-affected');
    await this.fill(dialog,{inspected:85,affected:86});
    await dialog.locator('#formulaError').filter({hasText:/cannot exceed inspected/i}).waitFor();
    assert.equal(await dialog.locator('[name=affected]').getAttribute('aria-invalid'),'true');
    await dialog.locator('[data-result-value]').first().waitFor({state:'hidden'});
    await this.fill(dialog,{affected:4});
    await this.result(dialog,400/85);
  }

  /** One physical quantity belongs to its original basis; unrelated values remain intact. */
  async fabricQuoteBasis(page) {
    const dialog=await this.formula(page,32);
    await this.fill(dialog,{from:'m',price:10,gsm:200,widthBasis:'open',width:150});
    await this.result(dialog,9.144);
    await this.fill(dialog,{from:'yd'});
    assert.equal(await dialog.locator('[name=price]').inputValue(),'');
    assert.equal(await dialog.locator('[name=width]').inputValue(),'150');
    await dialog.locator('[data-result-value]').first().waitFor({state:'hidden'});
    await this.screenshot(page,'fabric-price-basis-withholds-result');
    await this.fill(dialog,{price:9.144});
    await this.result(dialog,10);
    await this.fill(dialog,{widthBasis:'flat'});
    assert.equal(await dialog.locator('[name=width]').inputValue(),'');
    assert.equal(await dialog.locator('[name=price]').inputValue(),'9.144');
  }

  /** Changing yarn or roll definitions resets only the numbers that changed meaning. */
  async textileBases(page) {
    for (const [id,entries,expected,key,next,cleared,keep] of [
      [1,{unit:'Nm',count:50},20,'unit','Ne','count',null],
      [2,{unitA:'Ne',countA:30,pliesA:2,unitB:'tex',countB:15,pliesB:1},54.36941649654904,'unitB','Nm','countB','countA'],
      [4,{unit:'TPM',twist:1000},25.4,'unit','TPI','twist',null],
      [31,{from:'kg',amount:20,gsm:180,widthBasis:'open',width:160},69.44444444444444,'from','m','amount','width']
    ]) {
      const dialog=await this.formula(page,id);
      await this.fill(dialog,entries);
      await this.result(dialog,expected);
      await this.fill(dialog,{[key]:next});
      assert.equal(await dialog.locator('[name="'+cleared+'"]').inputValue(),'','formula '+id);
      if(keep)assert.equal(await dialog.locator('[name="'+keep+'"]').inputValue(),String(entries[keep]),'formula '+id+' independent input');
      await dialog.locator('#formulaClose').click();
    }
  }

  /** A known stitch name does not imply that the operator selected a reference factor. */
  async threadProvenance(page) {
    const dialog=await this.formula(page,57);
    await this.fill(dialog,{stitch:'301',length:4});
    await dialog.locator('#formulaNotice').filter({hasText:/reference|measured factor/i}).waitFor();
    assert.equal(await dialog.locator('[data-result-value]').count(),0);
    await dialog.locator('.formula-reference-btn').click();
    await this.result(dialog,10);
    await this.fill(dialog,{extra:10});
    await this.result(dialog,11);
    await this.text(dialog.locator('#formulaResults'),/Coats reference/i);
  }
}

/** CLI entry; fail if any case fails and always release browser/listener. */
async function main() {
  const server=new ReadOnlyFixtureServer();
  let browser;
  try {
    const origin=await server.start();
    browser=await chromium.launch({headless:true,args:['--no-sandbox'],
      ...(process.env.CHROMIUM_PATH?{executablePath:process.env.CHROMIUM_PATH}:{})});
    const proof=new CommercialUseCaseProof(browser,origin);
    const cases=[
      ['measured pack identity resets derived inputs',proof.measuredIdentity],
      ['legacy preset never confirms commercial loading',proof.nonCommercialPreset],
      ['partial mixed-carton subtotal survives',proof.mixedCartons],
      ['assortment demo does not hand off an assumed pack',proof.assortmentAndDemo],
      ['actual sewing output gives observed efficiency',proof.observedEfficiency],
      ['measured thread demand without a cone assumption',proof.threadOrder],
      ['measured dye bath gives dose and disclosed stock volume',proof.dyeMeasuredBath],
      ['raw fibre displays a justified intermediate first',proof.fibreIntermediate],
      ['contradictory inspection counts get a specific error',proof.qualityCounts],
      ['price basis does not silently reinterpret a quote',proof.fabricQuoteBasis],
      ['textile unit switches reset the affected inputs only',proof.textileBases],
      ['thread factor provenance is explicit',proof.threadProvenance]
    ];
    const outcomes=[];
    for (const [label,scenario] of cases) outcomes.push(await proof.check(label,scenario));
    if (outcomes.some(outcome=>!outcome)) process.exitCode=1;
    console.log(outcomes.filter(Boolean).length+'/'+outcomes.length+' browser use cases passed');
  } finally {
    await browser?.close();
    if (server.listener?.listening) await server.close();
  }
}

main().catch(error=>{console.error(error);process.exitCode=1;});
