/**
 * Independent Chromium release proof for the calculator and its integration.
 * Serves the exact checkout on a loopback-only HTTP origin, with no writes.
 * Pass CHROMIUM_PATH for a system browser; optionally set
 * VESA_CALCULATOR_LIVE_ORIGIN=https://vesaent.com for a post-release readback.
 * Only synthetic values are used. Requests outside the test origin are blocked.
 */
'use strict';

const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const {chromium} = require('playwright');
const textile = require('../textile-formulas.js');
const apparel = require('../apparel-formulas.js');

const SLUG = 'textile-apparel-calculator';
const ROUTE = `/apps/${SLUG}/`;
const ROOT = path.resolve(__dirname, '../../..');
const APP_NAMES = Object.freeze([
  'aql', 'ppm', 'tna', 'costing', 'packing-container', 'tech-pack-spec', 'purchase-order',
  'lc-payment', 'sampling-approval', 'fabric-trims', 'shipment-documentation',
  'production-tracker', 'factory-vendor', 'label-artwork-approval', 'buyer-crm',
  'fabric-supplier-comparison', 'claims-disputes', 'product-development',
  'factory-capacity', 'freight-booking', 'chess-360'
]);
const EXPECTED_DIRECTORY = Object.freeze('textile-apparel-calculator costing purchase-order tna tech-pack-spec sampling-approval fabric-trims ppm production-tracker aql packing-container shipment-documentation freight-booking label-artwork-approval factory-capacity lc-payment fabric-supplier-comparison factory-vendor product-development buyer-crm claims-disputes chess-360'.split(' '));
const NAMES = Object.freeze({en:'Calculator',bn:'ক্যালকুলেটর',hi:'कैलकुलेटर',ta:'கணிப்பான்',es:'Calculadora'});
const MIME = Object.freeze({
  '.html': 'text/html; charset=utf-8', '.css': 'text/css', '.js': 'text/javascript',
  '.json': 'application/json', '.png': 'image/png', '.ico': 'image/x-icon',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.jpg': 'image/jpeg',
  '.woff2': 'font/woff2', '.woff': 'font/woff', '.ttf': 'font/ttf',
  '.webmanifest': 'application/manifest+json'
});

/**
 * Owns a checkout-only instance used for tests. Requests cannot write files or
 * escape the served repository. The caller closes the listener in finally.
 */
class CheckoutServer {
  /** Start the isolated read-only server and return its actual loopback URL. */
  async start() {
    this.listener = http.createServer((request, response) => this.serve(request, response));
    await new Promise((resolve, reject) => {
      this.listener.once('error', reject);
      this.listener.listen(0, '127.0.0.1', resolve);
    });
    return `http://127.0.0.1:${this.listener.address().port}`;
  }

  /** Serve only GET/HEAD tracked or candidate files from the checkout. */
  serve(request, response) {
    try {
      if (!['GET','HEAD'].includes(request.method)) return response.writeHead(405).end();
      const pathname = decodeURIComponent(new URL(request.url, 'http://loopback').pathname);
      let location = path.resolve(ROOT, `.${pathname}`);
      if (location !== ROOT && !location.startsWith(ROOT + path.sep)) return response.writeHead(403).end();
      if (fs.statSync(location, {throwIfNoEntry:false})?.isDirectory()) location = path.join(location, 'index.html');
      if (!fs.existsSync(location)) return response.writeHead(404).end();
      const physical = fs.realpathSync(location);
      if (!physical.startsWith(ROOT + path.sep)) return response.writeHead(403).end();
      const payload = request.method === 'HEAD' ? undefined : fs.readFileSync(physical);
      return response.writeHead(200, {'Content-Type':MIME[path.extname(physical)] ?? 'application/octet-stream', 'Cache-Control':'no-store'}).end(payload);
    } catch {
      return response.writeHead(400).end();
    }
  }

  /** Release this suite's server; no external state is affected. */
  async close() {
    this.listener?.closeAllConnections();
    if (this.listener) await new Promise(resolve => this.listener.close(resolve));
  }
}

/**
 * Owns one candidate or verified live proof. Screens are exercised through
 * user-visible controls, and registry fixtures are comparison data only.
 */
class BrowserProof {
  constructor(browser, origin) {
    this.browser = browser;
    this.origin = origin;
  }

  /** Configure a fresh synthetic session and observe all outgoing requests. */
  async context(width, language = 'en') {
    const context = await this.browser.newContext({
      viewport: {width,height:width <= 390 ? 844 : 1000}, serviceWorkers:'block'
    });
    await context.addInitScript(locale => localStorage.setItem('vesa.app.language', locale), language);
    const activity = [];
    await context.route('**/*', route => {
      const request = route.request();
      const target = new URL(request.url());
      activity.push({url:request.url(),method:request.method(),body:request.postData()});
      return target.origin === this.origin ? route.continue() : route.abort();
    });
    const page = await context.newPage();
    page.setDefaultTimeout(9000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    return {context, activity, page, errors};
  }

  /** Compare the complete route list to the independently inspected 21-app baseline. */
  async directory(page, locale) {
    const response = await page.goto(this.origin + '/apps/', {waitUntil:'domcontentloaded'});
    assert.equal(response.status(), 200);
    const tile = page.locator(`[data-app-id="${SLUG}"]`);
    const link = page.locator(`#appCatalogue a[href="${ROUTE}"]`);
    await link.waitFor();
    const routes = (await page.locator('#appCatalogue a[href^="/apps/"]').evaluateAll(
      nodes => nodes.map(node => node.getAttribute('href'))
    ));
    assert.deepEqual(routes, EXPECTED_DIRECTORY.map(app => `/apps/${app}/`));
    assert.deepEqual(routes.slice().sort(), [...APP_NAMES.map(app => `/apps/${app}/`), ROUTE].sort());
    assert.equal(await tile.locator('h3').textContent(), NAMES[locale]);
    const icon = tile.locator('img');
    assert.equal(await icon.getAttribute('src'), '/assets/app-icons-3d/textile-apparel-calculator.svg');
    assert.ok(await icon.evaluate(async image => { await image.decode(); return image.naturalWidth > 0; }));
    assert.equal(await page.locator('html').getAttribute('lang'), locale);
    assert.equal(await page.locator('.vesa-workspace').count(), 1, 'single shared directory shell');
    await page.locator('[data-app-group="product"]').click();
    assert.equal(await page.locator('#appCatalogue .app-tile').first().getAttribute('data-app-id'), SLUG);
    const search = page.locator('#appSearch');
    await search.fill(SLUG);
    assert.equal(await page.locator('#appCatalogue a[href^="/apps/"]').count(), 1);
    if (await tile.count()) await tile.first().waitFor();
    await link.click();
    await page.locator('#quickWorkflowDialog').waitFor({state:'attached'});
    assert.equal(await page.locator('#formulaList [data-formula-id]').count(),80);
    assert.equal(await page.locator('main dialog[open]').count(),0);
    await page.locator('#formulaSearch').waitFor();
    assert.equal(await page.locator('#calculatorTitle').textContent(), NAMES[locale]);
    assert.equal(new URL(page.url()).pathname, ROUTE);
    assert.equal(await page.locator('.vesa-workspace').count(), 1, 'single calculator shell');
  }

  /** Select a formula by its title, without relying on internal state. */
  async select(page, definition) {
    if(await page.locator('#formulaDetails').getAttribute('open')!==null)await page.locator('#formulaClose').click();
    const search = page.locator('#formulaSearch');
    await search.fill(definition.title);
    const card = page.locator(`[data-formula-id="${definition.id}"]`);
    await card.waitFor();
    await card.click();
    assert.ok(await page.locator('#formulaDetails[open]').isVisible());
    assert.ok((await page.locator('#formulaTitle').innerText()).includes(definition.title));
  }

  /** Verify each published example and a manual input event without Calculate. */
  async runExample(page, definition) {
    await this.select(page, definition);
    await page.locator('#formulaExample').click();
    for (const field of definition.fields) {
      if (field.visibleWhen && definition.sample.inputs[field.visibleWhen.key] !== field.visibleWhen.value) continue;
      await page.locator(`#formulaForm [name="${field.key}"]`).waitFor();
    }
    const expected = Array.isArray(definition.sample.expected) ? definition.sample.expected : [definition.sample.expected];
    const rows = page.locator('#formulaResults [data-result-value]');
    await rows.first().waitFor();
    const numeric = definition.fields.find(field=>!field.options&&
      (!field.visibleWhen||definition.sample.inputs[field.visibleWhen.key]===field.visibleWhen.value));
    const field=page.locator(`#formulaForm [name="${numeric.key}"]`);
    const valueBefore=await field.inputValue();
    await field.fill('');
    assert.equal(await rows.count(),0,`#${definition.id}: stale result with a blank required input`);
    assert.equal(await page.locator('#formulaError').isVisible(),false);
    await field.fill(valueBefore);
    await rows.first().waitFor();
    assert.ok(await field.evaluate(el=>el===document.activeElement),`#${definition.id}: live calculation moved focus`);
    assert.equal(await rows.count(), expected.length, `#${definition.id} on-screen result count`);
    for (const [i,value] of expected.entries()) {
      const observed = Number(await rows.nth(i).getAttribute('data-result-value'));
      assert.ok(Number.isFinite(observed) && Math.abs(observed - value) <= Math.max(0.0051, Math.abs(value)*1e-10),
        `#${definition.id}: expected ${value}, got ${observed}`);
    }
    await page.locator('#formulaMethod > summary').click();
    assert.ok((await page.locator('#formulaExpression').innerText()).trim());
    await page.locator('#formulaClose').click();
    assert.equal(await page.locator('#formulaDetails[open]').count(),0);
  }

  /** Start with minimal inputs on real cards; optional fields never block unrelated rows. */
  async partialResults(page,registry) {
    const f=key=>page.locator(`#formulaForm [name="${key}"]`);
    const rows=page.locator('#formulaResults [data-result-value]');
    const active=async(id,fills,number)=>{
      await this.select(page,registry.find(row=>row.id===id));
      for(const [k,v] of Object.entries(fills))await f(k).fill(String(v));
      await page.locator(`#formulaResults [data-result-value="${number}"]`).first().waitFor();
    };
    const close=()=>page.keyboard.press('Escape');
    await active(41,{lb:50,la:48},-4);
    assert.equal(await f('wb').isVisible(),false);
    await page.getByText('Add width measurements',{exact:true}).click();
    await f('wb').fill('40');await f('wa').fill('39');
    await page.locator('#formulaResults [data-result-value="-2.5"]').waitFor();
    assert.equal(await rows.count(),2);await close();
    await active(65,{observed:10,rating:90},9);
    assert.equal(await f('allow').isVisible(),false);
    await page.getByText('Add allowance for standard time',{exact:true}).click();
    await f('allow').fill('10');
    await f('basis').selectOption('standard');
    await page.locator('#formulaResults [data-result-value="10"]').waitFor();await close();
    await active(80,{electric:600,output:400},1.5);
    assert.equal(await page.getByText('Total',{exact:true}).count(),0);
    await page.getByText('Add non-overlapping thermal energy',{exact:true}).click();
    await f('thermal').fill('0');await page.getByText('Total',{exact:true}).waitFor();
    await f('thermal').fill('');
    await page.locator('#formulaResults [data-result-value="1.5"]').waitFor();
    assert.equal(await page.getByText('Total',{exact:true}).count(),0);await close();
    await this.select(page,registry.find(row=>row.id===32));
    await f('from').selectOption('m');await f('price').fill('3');
    await page.locator('#formulaResults [data-result-value="2.7432"]').waitFor();
    assert.equal(await f('gsm').isVisible(),false);
    await page.getByText('Add GSM and width for price by weight',{exact:true}).click();
    await f('gsm').fill('0');
    await page.locator('#formulaResults [data-result-value="2.7432"]').waitFor();
    assert.match(await page.locator('#formulaNotice').textContent(),/optional input|ঐচ্ছিক|वैकल्पिक|optional|opcional/i);
    await close();
    await this.select(page,registry.find(row=>row.id===57));
    await f('stitch').selectOption('301');await f('length').fill('4');
    assert.equal(await rows.count(),0);
    await page.getByRole('button',{name:'Use Coats reference'}).click();
    await page.locator('#formulaResults [data-result-value="10"]').waitFor();
    assert.match(await page.locator('#formulaResults').innerText(),/Coats reference/);
    await close();
    await page.locator('#formulaSearch').fill('');
  }

  /** Mobile layout regressions fail for horizontal page overflow. */
  async geometry(page, width) {
    const dimensions = await page.evaluate(() => [document.documentElement.scrollWidth, document.body.scrollWidth]);
    assert.ok(dimensions.every(value => value <= width + 1),
      `viewport ${width}px, rendered widths: ${dimensions}`);
  }

  /** Check modes, all launch tiles, empty searches and the alternate GSM workflow. */
  async controls(page, registry) {
    const search = page.locator('#formulaSearch');
    const process = page.locator('#formulaGroup');
    await search.fill('');
    await process.selectOption('Packing & shipping');
    assert.equal(await page.locator('[data-workflow-id]').count(),2);
    assert.equal(await page.locator('[data-formula-id]').count(),0);
    await process.selectOption('');
    assert.equal(await page.locator('#formulaList [data-workflow-id]').count(),7);
    assert.equal(await page.locator('#formulaList button .gallery-tile-icon svg').count(),87);
    const badges=page.locator('#formulaList .gallery-tile-icon');
    const iconProof=await badges.evaluateAll(nodes=>nodes.map(node=>{
      const style=getComputedStyle(node);
      const svg=node.querySelector('svg');
      return {key:node.parentElement.dataset.formulaId??node.parentElement.dataset.workflowId,
        color:node.dataset.color,path:svg.querySelector('path').getAttribute('d'),
        visible:node.getBoundingClientRect().width>=22,decorative:svg.getAttribute('aria-hidden'),
        ink:style.getPropertyValue('--icon-ink').trim(),deep:style.getPropertyValue('--icon-deep').trim()};
    }));
    assert.equal(new Set(iconProof.map(x=>x.color)).size,12);
    assert.ok(new Set(iconProof.map(x=>x.path)).size>=75);
    assert.equal(new Set(iconProof.map(x=>x.path+"|"+x.color)).size,87);
    assert.ok(iconProof.every(x=>x.visible&&x.decorative==='true'));
    const luminance=hex=>{
      const rgb=[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)/255).map(x=>x<=.04045?x/12.92:((x+.055)/1.055)**2.4);
      return rgb[0]*.2126+rgb[1]*.7152+rgb[2]*.0722;
    };
    assert.ok(iconProof.every(x=>(luminance(x.deep)+.05)/(luminance(x.ink)+.05)>=4.5));
    const key='52',chosen=iconProof.find(x=>x.key===key);
    await search.fill(key);
    assert.equal(await badges.count(),1);
    assert.equal(await badges.first().getAttribute('data-color'),chosen.color);
    await search.fill('');

    assert.equal(await page.locator('#formulaList [data-formula-id]').count(),registry.length);
    assert.ok(await page.locator('.formula-gallery-section').count()>5);
    const last=page.locator('#formulaList [data-formula-id="80"]');
    await last.click();
    assert.equal(await page.locator('#formulaDetails[open]').count(),1);
    await page.keyboard.press('Escape');
    assert.equal(await page.locator('#formulaDetails[open]').count(),0);
    assert.equal(await page.locator(':focus').getAttribute('data-formula-id'),'80');
    await search.fill('no-formula-matches-this-synthetic-query');
    assert.equal(await page.locator('#formulaList [data-formula-id]').count(), 0);
    const definition = registry.find(row => row.id === 30);
    await this.select(page, definition);
    const source = page.locator('#formulaSource');
    assert.match(await source.getAttribute('href'), /^https:\/\//);
    assert.match(await source.getAttribute('rel'), /noopener/);
    await page.locator('#formulaForm [name="basis"]').selectOption('oz');
    assert.ok(!await page.locator('#formulaForm [name="area"]').isVisible());
    await page.locator('#formulaForm [name="mass"]').fill('2');
    const results = page.locator('#formulaResults [data-result-value]');
    await results.first().waitFor();
    assert.ok(Math.abs(Number(await results.first().getAttribute('data-result-value')) - 67.81149494976426) < 1e-9);
    await page.locator('#formulaForm [name="basis"]').selectOption('swatch');
    assert.equal(await results.count(),0);
    await page.locator('#formulaForm [name="mass"]').fill('2');
    await page.locator('#formulaForm [name="area"]').fill('100');
    await results.first().waitFor();
    assert.equal(await results.first().getAttribute('data-result-value'),'200');
    await page.locator('#formulaCalculate').click();
    assert.equal(await results.first().getAttribute('data-result-value'),'200');
    await page.locator('#formulaForm [name="area"]').fill('105');
    await page.locator('#formulaReset').click();
    assert.ok(!await page.locator('#formulaResults').isVisible());
    await page.locator('#formulaClose').click();
  }

  /** Check that a recognisable synthetic input is only in the active document. */
  async privacy(page, activity, definition) {
    await this.select(page, definition);
    await page.locator('#formulaExample').click();
    const numeric = definition.fields.find(field => !field.options &&
      (!field.visibleWhen || definition.sample.inputs[field.visibleWhen.key] === field.visibleWhen.value));
    assert.ok(numeric, 'privacy fixture requires a numeric field');
    const field = page.locator(`#formulaForm [name="${numeric.key}"]`);
    await field.fill('');
    await page.locator('#formulaCalculate').click();
    assert.ok(!await page.locator('#formulaResults').isVisible(), 'a blank must not leave a displayed result');
    const sentinel = '9712.345678';
    await field.fill(sentinel);
    await page.locator('#formulaCalculate').click();
    assert.ok(!page.url().includes(sentinel));
    const saved = await page.evaluate(() =>
      [localStorage,sessionStorage].flatMap(storage =>
        Array.from({length:storage.length}, (_, i) => [storage.key(i),storage.getItem(storage.key(i))])
      )
    );
    assert.ok(!JSON.stringify(saved).includes(sentinel), 'calculator input retained in browser storage');
    assert.ok(!JSON.stringify(activity).includes(sentinel), 'calculator input made a network request');
    assert.ok(activity.every(request => request.method === 'GET' && !request.body), 'unexpected mutating network request');
    await page.reload({waitUntil:'domcontentloaded'});
    await this.select(page, definition);
    assert.notEqual(await field.inputValue(), sentinel, 'calculator input survived reload');
  }

  /** Exercise all six decisions with visible phone controls and synthetic examples. */
  async quickDesk(page) {
    const desk=page.locator('#quickDesk');
    const result=desk.locator('.decision-result strong');
    const note=desk.locator('.decision-result > p');
    const open=async key=>{if(await desk.locator('dialog[open]').count())await act('close');await page.locator(`[data-workflow-id="${key}"]`).click();};
    const act=key=>desk.locator(`[data-decision="${key}"]`).first().click();
    const mode=key=>desk.locator(`[data-decision-mode="${key}"]`).click();
    const calc=()=>desk.getByRole('button',{name:'Calculate',exact:true}).click();
    const field=(key,i=0)=>desk.locator(`input[name="${key}"]`).nth(i);
    await desk.locator('dialog').waitFor({state:'attached'});
    assert.equal(await desk.locator('nav button').count(),0);
    assert.equal(await page.locator('#formulaList [data-workflow-id]').count(),7);
    assert.match(await page.locator('#formulaList .formula-gallery-section').first().innerText(),/CBM/);
    assert.doesNotMatch(await page.locator('main').innerText(),/80 formula/i);
    assert.doesNotMatch(await desk.innerText(),/Production target|Invoice line/);
    for(const [key,expected,name,changed] of [['fabric','9,500 pcs','stock','100'],['sewing','562 pcs','operators','30'],
      ['cartons','7.2 m³','qty','200'],['woven','128.57 GSM','ppi','70'],['dye','772 L','fabric','120'],['thread','26 cones','pieces','20000']]){
      await open(key);await act('example');
      assert.equal(await result.textContent(),expected,key);
      assert.ok(await desk.locator('tbody tr').count()>0);
      const input=field(name),original=await input.inputValue();
      await input.fill(changed);
      await result.waitFor();
      assert.notEqual(await result.textContent(),expected,key+' live edit');
      assert.ok(await input.evaluate(e=>e===document.activeElement),key+' focus moved');
      await input.fill(original);
      await result.waitFor();
      assert.equal(await result.textContent(),expected,key+' live restore');
    }
    await open('fabric');await act('example');
    assert.match(await note.innerText(),/Limited by Rib/);
    await field('stock',1).fill('');await calc();assert.equal(await result.textContent(),'1,775.74 kg');
    await open('sewing');await mode('staff');await act('example');
    assert.equal(await result.textContent(),'22 operators');
    await field('breaks').fill('480');await calc();
    assert.equal(await result.count(),0);
    assert.match(await desk.locator('.decision-error').innerText(),/less than/);
    await open('cartons');await mode('volume');await act('example');
    assert.equal(await result.textContent(),'7.2 m³');
    await act('add');for(const [k,v] of Object.entries({length:40,width:30,height:25,qty:10})) await field(k,1).fill(String(v));
    await result.waitFor();assert.equal(await result.textContent(),'7.5 m³');
    await act('remove');await result.waitFor();assert.equal(await result.textContent(),'7.2 m³');
    await mode('assort');await act('example');assert.equal(await result.textContent(),'1.08 m³');
    assert.equal(await desk.getByRole('button',{name:'Use this carton in Container Load'}).count(),0);
    await field('ratio',1).fill('');
    assert.equal(await desk.getByRole('button',{name:'Use this carton in Container Load'}).count(),0);
    assert.equal(await result.count(),0);
    await field('ratio',1).fill('12');
    await result.waitFor();
    assert.equal(await desk.getByRole('button',{name:'Use this carton in Container Load'}).count(),0);
    await mode('limit');await act('example');assert.equal(await result.textContent(),'111 cartons');
    await open('woven');await mode('ppi');await act('example');
    assert.equal(await result.textContent(),'72 PPI');
    await open('dye');await act('example');await field('stock').fill('0.1');await calc();
    assert.equal(await result.count(),0);
    assert.match(await desk.locator('.decision-error').innerText(),/exceed/);
    await act('clear');assert.equal(await field('fabric').inputValue(),'');
    await open('cartons');await mode('volume');await act('clear');
    for(const [k,v] of Object.entries({length:50,width:40,height:30,qty:101}))await field(k).fill(String(v));
    await result.waitFor();assert.equal(await result.textContent(),'6.06 m³');
    await mode('limit');await mode('volume');
    assert.equal(await field('length').inputValue(),'50');assert.equal(await field('qty').inputValue(),'101');
    await act('example');assert.equal(await result.textContent(),'7.2 m³');
    await desk.getByRole('button',{name:'Back to my inputs',exact:true}).click();
    await result.waitFor();assert.equal(await field('qty').inputValue(),'101');assert.equal(await result.textContent(),'6.06 m³');
    await open('sewing');await open('cartons');
    assert.equal(await field('qty').inputValue(),'101');
    await act('close');
  }

  /** Check first-use task search and an answer that remains on-screen while editing.
   * Uses synthetic swatch values; does not depend on text clipping or screenshots alone. */
  async screenFirst(page, registry) {
    const search=page.locator('#formulaSearch');
    for(const [query,key] of [['கண்டெய்னர்','container'],['எத்தனை பீஸ்','container'],['எவ்வளவு துணி','fabric'],['container load','container'],['fabric booking','fabric'],['சாயம்','dye'],['contenedor','container'],['cartón','cartons'],['metros cúbicos','cartons']]){
      await search.fill(query);
      assert.ok(await page.locator('#formulaList [data-workflow-id="'+key+'"]').count(),query);
    }
    for(const [query,id] of [['துணி எடை',30],['துணி எடை',31],['சாயம்',34]]){
      await search.fill(query);
      assert.ok(await page.locator('#formulaList [data-formula-id="'+id+'"]').count(),query+' → '+id);
    }
    await this.select(page,registry.find(row=>row.id===30));
    const box=page.locator('#formulaDetails');
    assert.equal(await box.locator('#formulaMethod').getAttribute('open'),null);
    await box.locator('[name=basis]').selectOption('swatch');
    assert.match(await box.locator('label[for=formula-input-mass]').innerText(),/weight.*\(g\)/);
    await box.locator('[name=mass]').fill('2');
    await box.locator('[name=area]').fill('100');
    await box.locator('#formulaJump:not([disabled])').waitFor();
    const value=box.locator('#formulaJumpValue');
    assert.match(await value.innerText(),/200/);
    const bounds=await value.boundingBox();
    assert.ok(bounds&&bounds.y>=0&&bounds.y+bounds.height<=844,'first result outside phone viewport');
    assert.ok(await box.locator('[name=area]').evaluate(input=>input===document.activeElement),'result should not take focus');
    await box.locator('#formulaJump').click();
    assert.equal(await page.evaluate(()=>document.activeElement.id),'formulaResults');
    await box.locator('[name=basis]').selectOption('gsm');
    assert.equal(await box.locator('[name=mass]').inputValue(),'','old units were silently reused');
    assert.ok(await box.locator('#formulaJump').isDisabled());
    assert.match(await box.locator('label[for=formula-input-mass]').innerText(),/g\/m²/);
    await box.locator('#formulaClose').click();
    for(const [id,label,value] of [[32,'Price per metre','3 /m'],[65,'Standard time','10 min']]){
      await this.select(page,registry.find(row=>row.id===id));
      await box.locator('#formulaExample').click();
      assert.equal(await box.locator('#formulaJumpLabel').innerText(),label);
      assert.equal(await box.locator('#formulaJumpValue').innerText(),value);
      await box.locator('#formulaClose').click();
    }
    await search.fill('');
  }

  /** Check the integrated factory journey via phone controls, including draft-to-measured safety gates. */
  async loading(page) {
    const desk=page.locator('#quickDesk'), planner=page.locator('#containerPlanner');
    await page.locator('[data-workflow-id="container"]').click();
    await planner.waitFor();
    assert.ok(await planner.evaluate(dialog=>dialog.matches(':modal')), 'loading planner is a native top-layer window');
    assert.equal(await planner.locator('[data-garment]').count(),5);
    const chooseModel=async()=>{
      const section=planner.locator('#containerOptions');
      if(await section.getAttribute('open')===null)await section.locator('summary').click();
      await section.locator('[data-eq="hc"]').click();
      await section.locator('summary').click();
    };
    await chooseModel();
    await planner.getByRole('button',{name:'Try jacket example',exact:true}).click();
    assert.equal(await planner.locator('.hero-number').textContent(),'5,460 pcs');
    assert.match(await planner.locator('#out').innerText(),/Model estimate: 2 containers/);
    assert.equal(await planner.locator('.garment-metric').filter({hasText:'Modeled packed CBM / container'}).locator('b').textContent(),'55.351 CBM');
    assert.equal(await planner.locator('.garment-metric').filter({hasText:'Total order carton CBM'}).locator('b').textContent(),'101.376 CBM');
    await planner.locator('[name="order"]').fill('5460');
    await planner.getByRole('button',{name:'Calculate now',exact:true}).click();
    assert.match(await planner.locator('#out').innerText(),/Model estimate: 1 container for this order/);
    await planner.locator('[name="order"]').fill('16381');
    await planner.getByRole('button',{name:'Calculate now',exact:true}).click();
    assert.match(await planner.locator('#out').innerText(),/Model estimate: 4 containers/);
    await planner.locator('#equipmentLimits summary').click();
    await planner.locator('#equipFields [name="cbm"]').fill('1.01376');
    await planner.locator('[name="order"]').fill('101');
    await planner.getByRole('button',{name:'Calculate now',exact:true}).click();
    assert.equal(await planner.locator('.hero-number').textContent(),'100 pcs');
    assert.match(await planner.locator('#out').innerText(),/Model estimate: 2 containers/);
    const field=name=>planner.locator('#equipFields [name="'+name+'"]');
    const order=planner.locator('[name="order"]');
    const run=()=>planner.getByRole('button',{name:'Calculate now',exact:true}).click();
    const preset=name=>planner.getByRole('button',{name,exact:true}).click();
    await field('cbm').fill('50');
    await field('road').fill('6500');
    await field('dw').fill('229');
    await order.fill('10000');
    await run();
    assert.match(await planner.locator('#out').innerText(),/Model estimate: 3 containers/);
    await planner.locator('#containerOptions summary').click();
    await preset('40′ High Cube');
    assert.equal(await field('cbm').inputValue(),'50');
    assert.equal(await field('road').inputValue(),'6500');
    assert.equal(await field('dw').inputValue(),'229');
    assert.match(await planner.locator('#out').innerText(),/Model estimate: 3 containers/);
    await preset('20′ Standard');
    assert.equal(await field('cbm').inputValue(),'50');
    assert.equal(await field('road').inputValue(),'6500');
    assert.equal(await field('dw').inputValue(),'234');
    await preset('40′ High Cube');
    assert.equal(await field('dw').inputValue(),'229');
    await run();
    assert.equal(await planner.locator('.hero-number').textContent(),'4,930 pcs');
    assert.match(await planner.locator('#out').innerText(),/Model estimate: 3 containers/);
    await planner.locator('#containerOptions summary').click();
    await field('dw').fill('234');
    await field('road').fill('');
    await planner.locator('#equipFields [name="cbm"]').fill('');
    await planner.locator('#equipmentLimits summary').click();
    await planner.locator('[name="order"]').fill('5460');
    await planner.locator('#packingProfile > summary').click();
    for(const [key,pcs] of [['tee','60'],['polo','40'],['dress','24'],['kids','48']]){
      await planner.locator('[data-garment="'+key+'"]').click();
      assert.equal(await planner.locator('.box [name="pcs"]').inputValue(),'');
      await planner.locator('#sample').click();
      assert.equal(await planner.locator('.box [name="pcs"]').inputValue(),pcs);
      assert.match(await planner.locator('#out').innerText(),/Illustrative packing inputs/);
      assert.equal(await planner.locator('[name="order"]').inputValue(),'5460');
      if(key==='tee'){
        const weight=planner.locator('.box [name="gross"]'),stack=planner.locator('.box [name="stack"]');
        assert.equal(await stack.isVisible(),false);
        assert.equal(await planner.locator('[data-eq="hc"]').isVisible(),false);
        await planner.getByText('Carton weight & stacking (optional)',{exact:true}).click();
        await stack.fill('');
        await run();
        assert.match(await planner.locator('#out').innerText(),/not checked: verified safe stacking height/i);
        await weight.fill('');
        await planner.getByText('Carton weight & stacking (optional)',{exact:true}).click();
        await run();
        const quick=await planner.locator('#out').innerText();
        assert.match(quick,/Model estimate: 1 container/);
        assert.match(quick,/not checked: sealed carton weight and payload, verified safe stacking height/i);
        assert.doesNotMatch(quick,/1 container is enough|CHECK INPUT|Infinity/);
      }

    }
    await planner.locator('[data-garment="jacket"]').click();
    await planner.locator('[name="order"]').fill('10000');
    await planner.getByText('More packing tools',{exact:true}).click();
    await planner.getByRole('button',{name:'Find a carton',exact:true}).click();
    await planner.getByRole('button',{name:'Try jacket example',exact:true}).click();
    assert.match(await planner.locator('.hero-number').textContent(),/cm/);
    await planner.locator('[data-size-result="0"]').click();
    assert.equal(await planner.locator('.box [name="pcs"]').inputValue(),'');
    assert.match(await planner.locator('#plannerInputNotice').innerText(),/Reference only/i);
    assert.equal(await planner.locator('.box [name="gross"]').inputValue(),'');
    assert.equal(await planner.locator('.box [name="stack"]').inputValue(),'');
    await planner.getByRole('button',{name:'Try jacket example',exact:true}).click();
    assert.equal(await planner.locator('.hero-number').textContent(),'5,460 pcs');
    await planner.getByRole('button',{name:'Pieces / container',exact:true}).click();
    await planner.getByRole('button',{name:'Try jacket example',exact:true}).click();
    assert.match(await planner.locator('#out').innerText(),/Straight rows/);
    assert.match(await planner.locator('#out').innerText(),/Rotated rows/);
    await planner.getByRole('button',{name:'Compare packs',exact:true}).click();
    await planner.getByRole('button',{name:'Try jacket example',exact:true}).click();
    assert.match(await planner.locator('.hero-number').textContent(),/2,172/);
    await planner.getByRole('button',{name:'Containers / order',exact:true}).click();
    await planner.getByRole('button',{name:'Try jacket example',exact:true}).click();
    assert.equal(await planner.locator('.hero-number').textContent(),'2 modeled containers');
    await planner.getByRole('button',{name:'Back to tools',exact:true}).click();
    assert.equal(await planner.isVisible(),false);
    await page.locator('[data-workflow-id="cartons"]').click();
    await desk.locator('[data-decision-mode="volume"]').click();
    await desk.locator('[data-decision="example"]').click();
    await desk.getByRole('button',{name:'Use this carton in Container Load'}).click();
    assert.match(await planner.locator('#plannerInputNotice').innerText(),/Illustrative carton.*Reference only/i);
    assert.equal(await planner.locator('.box [name="l"]').inputValue(),'');
    assert.equal(await planner.locator('.box [name="pcs"]').inputValue(),'');
    assert.equal(await planner.locator('.box [name="gross"]').inputValue(),'');
    await planner.getByRole('button',{name:'Back to tools',exact:true}).click();
    // New packing templates don't invent carton data. Check a fresh mobile
    // job, two VESA packing scenarios, and the exact demo provenance paths.
    await page.reload();
    await page.locator('[data-workflow-id="container"]').click();
    const box=name=>planner.locator('.box [name="'+name+'"]');
    const form=async values=>{for(const [key,value] of Object.entries(values))await box(key).fill(String(value));};
    const metric=label=>planner.locator('.garment-metric').filter({hasText:label}).locator('b').textContent();
    assert.equal(await planner.locator('#packingStyle optgroup').count(),3);
    assert.equal(await planner.locator('#packingStyle optgroup option').count(),20);
    assert.equal(await planner.locator('[data-pack]').count(),6);
    if(await planner.locator('#packingProfile').getAttribute('open')===null)await planner.locator('#packingProfile > summary').click();
    await planner.locator('#packingStyle').selectOption({label:'Crew-neck tee'});
    assert.equal(await box('pcs').inputValue(),'');
    await chooseModel();
    await order.fill('40000');
    await form({l:60,w:40,h:32,pcs:50});
    await preset('64 CBM');
    await run();
    assert.equal(await metric('Cartons for order'),'800');
    assert.equal(await metric('Total order carton CBM'),'61.44 CBM');
    assert.match(await planner.locator('#out').innerText(),/Model estimate: 1 container/);
    await planner.getByRole('button',{name:'Blister pack',exact:true}).click();
    await planner.locator('#pcsPerBlister').fill('2');
    await planner.locator('#blistersPerCarton').fill('40');
    await planner.locator('#applyBlisterCount').click();
    assert.equal(await box('pcs').inputValue(),'80');
    await form({l:60,w:40,h:40});await run();
    assert.equal(await metric('Cartons for order'),'500');
    assert.equal(await metric('Total order carton CBM'),'48 CBM');
    await box('h').fill('55');await run();
    assert.equal(await metric('Total order carton CBM'),'66 CBM');
    assert.match(await planner.locator('#out').innerText(),/Model estimate: 2 containers/);
    await planner.locator('#equipmentLimits summary').click();
    await field('cbm').fill('60');await run();
    assert.equal(await metric('Effective carton CBM limit'),'60 CBM');
    await planner.locator('#equipmentLimits summary').click();
    if(await planner.locator('#packingProfile').getAttribute('open')===null)await planner.locator('#packingProfile > summary').click();
    await planner.locator('#packingStyle').selectOption({label:'Woven blouse'});
    assert.equal(await order.inputValue(),'40000');
    assert.equal(await box('pcs').inputValue(),'');
    await page.reload();
    await page.locator('[data-workflow-id="container"]').click();
    await planner.locator('#sample').click();
    await planner.getByRole('button',{name:'Back to tools',exact:true}).click();
    await page.locator('[data-workflow-id="cartons"]').click();
    await desk.locator('[data-decision-mode="volume"]').click();
    await desk.locator('[data-decision="example"]').click();
    await desk.getByRole('button',{name:'Use this carton in Container Load'}).click();
    assert.match(await planner.locator('#plannerInputNotice').innerText(),/Illustrative carton.*Reference only/i);
    assert.equal(await order.inputValue(),'');
    await run();
    assert.equal(await planner.getByText('Total order carton CBM',{exact:true}).count(),0);
    await order.fill('10000');await planner.locator('#sample').click();
    await box('l').fill('61');
    assert.equal(await order.inputValue(),'10000');
    assert.equal(await box('gross').inputValue(),'');
    assert.equal(await box('stack').inputValue(),'');
    await planner.getByRole('button',{name:'Back to tools',exact:true}).click();
    // Direct live trial calculation in the user-facing dialog. No Calculate
    // button click occurs between changes or before checking the outputs.
    for(const width of [320,390,1440]){
      await page.setViewportSize({width,height:860});await page.reload();
      await page.locator('[data-workflow-id="container"]').click();
      await planner.getByRole('button',{name:'I have a carton',exact:true}).click();
      if(await planner.locator('#packingProfile').getAttribute('open')===null)await planner.locator('#packingProfile > summary').click();
      await planner.locator('#packingStyle').selectOption({label:'Crew-neck tee'});
      await planner.locator('#buyerShipping > summary').click();
      const buyerField=name=>planner.locator('#buyerPanel [name="'+name+'"]');
      const buyerFill=async values=>{for(const [k,v] of Object.entries(values))await buyerField(k).fill(String(v));};
      await chooseModel();
      await order.fill('40000');await preset('64 CBM');
      await buyerFill({oL:60,oW:40,oH:32,iL:58,iW:38,iH:28,uL:22,uW:16,uH:4,unitPieces:1,net:240,wrap:10,tare:600});
      await planner.getByRole('button',{name:'Use 15 kg buyer cap',exact:true}).click();
      await planner.locator('#out').getByText('35 pieces / carton',{exact:true}).waitFor();
      assert.match(await planner.locator('#out').innerText(),/Carton space/);
      await buyerField('uH').fill('2');
      await planner.locator('#out').getByText('57 pieces / carton',{exact:true}).waitFor();
      assert.match(await planner.locator('#out').innerText(),/Buyer gross limit/);
      await planner.getByRole('button',{name:'Compare 2 pack counts',exact:true}).click();
      await buyerFill({countA:40,heightA:22,countB:60,heightB:32});
      const optionA=planner.locator('.buyer-result').filter({hasText:'Option A'});
      const optionB=planner.locator('.buyer-result').filter({hasText:'Option B'});
      await optionB.locator('td').getByText('Over buyer gross cap',{exact:true}).waitFor();
      assert.match(await optionA.innerText(),/10\.6 kg[\s\S]*Within entered buyer gross cap/);
      assert.match(await optionB.innerText(),/0\.0768 CBM[\s\S]*15\.6 kg[\s\S]*Over buyer gross cap/);
      assert.doesNotMatch(await optionB.innerText(),/Containers in model/);
      await buyerField('limit').fill('14.9996');
      await planner.getByText('Buyer gross cap: 14.9996 kg / carton.',{exact:true}).waitFor();
      await buyerField('limit').fill('16');
      await optionB.getByText('Containers in model',{exact:true}).waitFor();
      await buyerField('heightB').fill('40');
      await optionB.getByText('0.096 CBM',{exact:true}).waitFor();
      await planner.getByRole('button',{name:'Blister pack',exact:true}).click();
      await buyerFill({oL:60,oW:40,iL:58,iW:38,uL:22,uW:16,uH:2,tare:600,limit:16,countA:40,heightA:22,unitPieces:10,net:2400,wrap:100});
      await order.fill('125');
      await optionA.getByText('Order check',{exact:true}).waitFor();
      assert.doesNotMatch(await optionA.innerText(),/Containers in model/);
      assert.ok(await planner.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
      await planner.getByRole('button',{name:'Back to tools',exact:true}).click();
    }
    await page.setViewportSize({width:390,height:860});
    await page.reload();await page.locator('[data-workflow-id="container"]').click();
    await planner.getByRole('button',{name:'I have a carton',exact:true}).click();
    await planner.getByRole('button',{name:'Check my carton count',exact:true}).click();
    assert.equal(await planner.getByRole('button',{name:'I have a carton',exact:true}).getAttribute('aria-pressed'),'true');
    await planner.locator('#buyerShipping > summary').click();
    const f=name=>planner.locator('#buyerPanel [name="'+name+'"]');
    for(const [key,value] of Object.entries({oL:60,oW:40,oH:22,iL:56,iW:36,iH:20,uL:28,uW:18,uH:2,unitPieces:1,net:230,wrap:10,tare:600,limit:15,checkCount:60}))await f(key).fill(String(value));
    await planner.getByText('Does not fit by entered dimensions',{exact:true}).waitFor();
    assert.match(await planner.locator('#plannerPreview strong').innerText(),/60 pieces.*40 by size/);
    assert.equal(await planner.getByText('Modeled pieces / container',{exact:true}).count(),0);
    await f('checkCount').fill('40');
    await planner.locator('#out td').getByText('Modeled fit by size',{exact:true}).waitFor();
    await f('iH').fill('30');await f('oH').fill('32');
    await planner.locator('#out td').getByText('Modeled fit by size, space left',{exact:true}).waitFor();
    await f('uH').fill('');
    await planner.locator('#out td').getByText(/Not checked: measure one folded pack/).waitFor();
    await planner.getByRole('button',{name:'I know how many pieces',exact:true}).click();
    for(const [k,v] of Object.entries({qty:40,l:28,w:18,h:2,packPieces:1}))await planner.locator('#sizingFields [name="'+k+'"]').fill(String(v));
    await planner.getByText(/Minimum inside size/).waitFor();
    assert.equal(await planner.locator('[data-size-result]').count(),0);
    await planner.getByText('Add carton allowance or outside limits',{exact:true}).click();
    await planner.locator('#sizingFields [name="wall"]').fill('2');
    await planner.locator('[data-size-result]').first().waitFor();
    await planner.getByRole('button',{name:'Back to tools',exact:true}).click();
    await page.setViewportSize({width:320,height:860});
    await page.locator('[data-workflow-id="fabric"]').click();
    await desk.locator('[data-decision="example"]').click();
    const body=desk.locator('fieldset').first();
    await body.locator('[name="basis"]').selectOption('area');
    await body.locator('[name="area"]').fill('8000');
    await body.locator('[name="gsm"]').fill('180');
    await desk.getByRole('button',{name:'Calculate',exact:true}).click();
    assert.equal(await desk.locator('.decision-result strong').textContent(),'9,500 pcs');
    assert.match(await desk.locator('.decision-result').innerText(),/144 g\/pc/);
    assert.doesNotMatch(await page.locator('main').innerText(),/private preview|80 formula|all calculations/i);
    await desk.locator('[data-decision="close"]').click();
  }

  /** Try each workflow with only the known inputs and assert the missing totals are withheld. */
  async optionalInputs(page) {
    const desk=page.locator('#quickDesk');
    const result=desk.locator('.decision-result');
    const run=()=>desk.getByRole('button',{name:'Calculate',exact:true}).click();
    const cases=[
      ['fabric',['loss','stock'],/Net fabric before loss/,/Add loss or allowance/],
      ['sewing',['breaks','efficiency'],/Reference output/,/assumes 100% efficiency/],
      ['cartons',['qty'],/CBM of one carton/,/Enter carton quantities/],
      ['woven',['warpCrimp','weftCrimp'],/Reference fabric weight/,/crimp omitted/],
      ['dye',['liquor','stock'],/Dye dose by addition/,/1,200 g/],
      ['thread',['waste','cone','usable'],/Thread before waste allowance/,/To count cones/]
    ];
    for(const [tool,fields,heading,note] of cases){
      await page.locator('[data-workflow-id="'+tool+'"]').click();
      await desk.locator('[data-decision="example"]').click();
      for(const field of fields)for(const item of await desk.locator('[name="'+field+'"]').all())await item.fill('');
      await run();
      const value=await result.innerText();
      assert.match(value,new RegExp(heading.source,"i"));assert.match(value,note);assert.doesNotMatch(value,/NaN|Infinity|undefined/);
      assert.equal(await desk.locator('.decision-error').isVisible(),false);
      if(tool==='cartons'){
        await desk.locator('[data-decision-mode="assort"]').click();
        await desk.locator('[data-decision="example"]').click();
        await desk.locator('[name="width"]').fill('');
        await run();
        assert.match(await result.innerText(),/15 full cartons/);
        assert.match(await result.innerText(),/Enter carton dimensions to calculate CBM/);
        assert.equal(await desk.getByRole('button',{name:'Use this carton in Container Load'}).count(),0);
      }
      await desk.locator('[data-decision="close"]').click();
    }
  }

  /** Exercise every added known-input formula and Quick Desk route through the public entry. */
  async knownStarts(page) {
    await page.goto(this.origin+ROUTE,{waitUntil:'domcontentloaded'});
    const cases=[
      [13,'stage-mass-balance',{raw:1000,prep:90},900],
      [17,'warp-yarn-contribution',{area:100,length:30,tex:20},60],
      [17,'weft-yarn-contribution',{area:100,length:20,tex:25},50],
      [31,'roll-linear-weight',{gsm:180,widthBasis:'open',width:160},.288],
      [34,'bath-and-dose',{load:40,ratio:8},320],
      [35,'stock-volume-from-mass',{mass:50,strength:200},250],
      [55,'marker-length-from-stock',{stock:102,plies:20,allow:.1},5],
      [57,'factor-from-sample',{seam:4,thread:10},2.5],
      [63,'speed-for-deadline',{pieces:21,heads:10,stitches:6000,available:36,handling:2},600],
      [65,'allowance-from-study',{observed:10,rating:90,standard:10,basis:'standard'},10],
      [67,'efficiency-for-target',{minutes:4800,pieces:300,smv:12},75],
      [73,'rate-from-affected',{inspected:100,affected:5},5],
      [76,'sigma-for-cpk',{low:90,high:110,mean:100,target:1.25},10/3.75]
    ];
    const dialog=page.locator('#formulaDetails'), results=page.locator('#formulaResults [data-result-value]');
    for(const [id,key,values,answer] of cases){
      await page.locator(`[data-formula-id="${id}"]`).click();
      await dialog.locator('.formula-known summary').click();
      const option=dialog.locator(`[data-known-goal="${key}"]`);
      assert.match(await option.innerText(),/Inputs:/);
      await option.click();
      assert.equal(await dialog.locator('#formulaGoal').inputValue(),key);
      assert.equal(await dialog.locator('.formula-known').getAttribute('open'),null);
      for(const [name,value] of Object.entries(values)){
        const field=dialog.locator(`#formulaInputs [name="${name}"]`);
        if(typeof value==='string')await field.selectOption(value);
        else await field.fill(String(value));
      }
      await results.first().waitFor();
      assert.ok(Math.abs(Number(await results.first().getAttribute('data-result-value'))-answer)<1e-6,`${id}: ${key}`);
      assert.ok(await dialog.evaluate(e=>e.scrollWidth<=e.clientWidth+1),`${id} has no horizontal overflow`);
      await dialog.locator('#formulaClose').click();
    }
    const desk=page.locator('#quickDesk'), quick=[['fabric','stock-materials','9,500 pcs'],['dye','dose-bath','1,600 g'],
      ['thread','length-per-garment','8.65 m/pc'],['cartons','shipment-density','625 pcs/m³'],
      ['sewing','attended-time','4,800 min'],['woven','ppi-from-warp','78 PPI']];
    for(const [tool,mode,value] of quick){
      await page.locator(`[data-workflow-id="${tool}"]`).click();
      await desk.locator(`[data-decision-mode="${mode}"]`).click();
      await desk.locator('[data-decision="example"]').click();
      assert.equal(await desk.locator('.decision-result strong').textContent(),value,mode);
      await desk.locator('[data-decision="close"]').click();
    }
    await page.locator('[data-workflow-id="container"]').click();
    const planner=page.locator('#containerPlanner'), out=planner.locator('#out');
    await planner.locator('[data-mode="capacity"]').click();
    const cbm=planner.locator('[name="capacityCbm"]');
    assert.equal(await planner.locator('[name="capacityOrder"]').isVisible(),false);
    await planner.locator('[name="capacityEquipment"]').selectOption('hc');
    assert.equal(await cbm.inputValue(),'');
    await cbm.fill('65');
    await planner.getByRole('button',{name:'Calculate now',exact:true}).click();
    assert.equal(await out.locator('tbody tr').count(),0);
    assert.doesNotMatch(await out.innerText(),/\d[\d,]*\s+(pieces|pcs|units|sets)|hypothetical|published pack examples/i);
    assert.equal(await planner.locator('[data-capacity-source], [data-capacity-example]').count(),0);
    const cap=key=>planner.locator(`[name="capacity${key}"]`);
    for(const [key,value] of Object.entries({L:60,W:40,H:32,Count:40}))await cap(key).fill(String(value));
    await planner.getByRole('button',{name:'Calculate now',exact:true}).click();
    assert.doesNotMatch(await out.innerText(),/33,840/,'dimensions and count cannot identify an unspecified pack');
    await cap('Style').fill('POLO-290');
    await cap('Packing').selectOption('flat');
    await cap('Unit').selectOption('pcs');
    for(const [key,value] of Object.entries({L:60,W:40,H:32,Count:40}))await cap(key).fill(String(value));
    await out.locator('.hero-number').filter({hasText:/^33,840 pcs$/}).waitFor();
    assert.match(await out.innerText(),/846/);
    await cap('Count').fill('40.5');
    await out.locator('.hero-number').filter({hasText:/^33,840 pcs$/}).waitFor({state:'hidden'});
    await cap('Count').fill('40');
    await planner.locator('[data-capacity-kind="order"]').click();
    await cap('Order').fill('40001');
    await out.locator('.hero-number').filter({hasText:/^76\.8768 CBM$/}).waitFor();
    assert.match(await out.innerText(),/1,001/);
    await planner.locator('[data-mode="budget"]').click();
    for(const field of ['budgetLength','budgetWidth','budgetPieces'])
      assert.equal(await planner.locator(`[name="${field}"]`).inputValue(),'');
    await planner.locator('[name="budgetQty"]').fill('40000');
    await planner.locator('[name="budgetCbm"]').fill('64');
    await out.getByText('625 pcs per CBM',{exact:true}).waitFor();
    assert.doesNotMatch(await out.innerText(),/\d+(?:\.\d+)? cm/,'height needs explicit carton base and count');
    const disclosure=planner.locator('#budgetOptions');
    if(await disclosure.locator('summary').count()&&await disclosure.getAttribute('open')===null)await disclosure.locator('summary').click();
    for(const [key,value] of Object.entries({budgetLength:60,budgetWidth:40,budgetPieces:40}))
      await planner.locator(`[name="${key}"]`).fill(String(value));
    await out.getByText(/26\.6 cm/).first().waitFor();
    await planner.locator('#budgetMeasured').check();
    await out.getByText(/26\.6 cm/).first().waitFor({state:'hidden'});
    assert.match(await out.innerText(),/OBSERVED PACKING DENSITY/);
    assert.ok(await planner.evaluate(e=>e.scrollWidth<=e.clientWidth+1));
    await planner.locator('#plannerBack').click();
    console.log(`PASS CBM paths, ${cases.length} known-input formula cases and ${quick.length} Quick Desk routes at ${page.viewportSize().width}px`);
  }

  /** Cover every formula in Chromium and targeted phone/localized states. */
  async prove() {
    const registry = [...textile,...apparel];
    if(process.env.VESA_KNOWN_ONLY==='1'){
      for(const width of [320,390,1440]){
        const run=await this.context(width);
        try{await this.knownStarts(run.page);assert.deepEqual(run.errors,[]);}
        finally{await run.context.close();}
      }
      return;
    }
    const desktop = await this.context(1440);
    try {
      await this.directory(desktop.page, 'en');
      await this.quickDesk(desktop.page);
      await this.loading(desktop.page);
      await this.optionalInputs(desktop.page);
      for (const definition of registry) await this.runExample(desktop.page, definition);
      await this.controls(desktop.page, registry);
      await this.partialResults(desktop.page,registry);
      await this.privacy(desktop.page, desktop.activity, registry.find(row => row.id === 30));
      await this.geometry(desktop.page, 1440);
      // The known-input suite uses its own fresh page state; it must not leave
      // selected Quick Desk modes in the legacy regression setup.
      await this.knownStarts(desktop.page);
      assert.deepEqual(desktop.errors, []);
    } finally {
      await desktop.context.close();
    }
    for (const [width,locale] of [[320,'ta'],[390,'bn'],[390,'hi'],[390,'es']]) {
      const mobile = await this.context(width, locale);
      try {
        await this.directory(mobile.page, locale);
        if (width === 320) { await this.screenFirst(mobile.page,registry); await this.partialResults(mobile.page,registry); await this.quickDesk(mobile.page); await this.loading(mobile.page); await this.optionalInputs(mobile.page); }
        await this.geometry(mobile.page, width);
        await this.runExample(mobile.page, registry.find(row => row.id === 49));
        await this.geometry(mobile.page, width);
        assert.deepEqual(mobile.errors, []);
      } finally {
        await mobile.context.close();
      }
    }
    const regression = await this.context(390);
    try {
      for (const slug of APP_NAMES) {
        const route = `/apps/${slug}/`;
        const response = await regression.page.goto(this.origin + route, {waitUntil:'domcontentloaded'});
        assert.equal(response.status(), 200, route);
        assert.equal(new URL(regression.page.url()).pathname, route, `${route}: unexpected navigation`);
      }
      const oldPage = regression.page;
      await oldPage.goto(this.origin + '/apps/ppm/');
      await oldPage.getByRole('button',{name:/^Practice Example|^Training Sample/i}).first().click();
      assert.match(await oldPage.locator('#ppmMobileStatus').innerText(), /123\/124.*1 critical open.*HOLD/);
      await oldPage.goto(this.origin + '/apps/aql/');
      await oldPage.getByRole('button',{name:/^Practice Example|^Training Sample/i}).first().click();
      await oldPage.locator('[data-example-kind]').first().waitFor();
      assert.deepEqual(await oldPage.locator('[data-example-kind]').allInnerTexts(), ['Apparel','Consumer goods']);
      await oldPage.goto(this.origin + '/apps/tna/');
      await oldPage.getByRole('button',{name:/^Practice Example|^Training Sample/i}).first().click();
      const overviewJump = oldPage.locator('[data-jump-work]').first();
      await overviewJump.click();
      assert.ok(await oldPage.evaluate(() => document.activeElement.classList.contains('tna-merch-sheet')),
        'TNA merchandising jump still lands on its expected sheet');
    } finally {
      await regression.context.close();
    }
    console.log('PASS integrated planning, 80 live Chromium formula examples and six live Quick Desk tools, privacy and empty input, four mobile locales, all 21 existing routes, and representative PPM/AQL/TNA workflows');
  }

  /** Run the suite and always release browser/network resources on failure. */
  static async main() {
    const server = new CheckoutServer();
    let browser;
    try {
      const live = process.env.VESA_CALCULATOR_LIVE_ORIGIN;
      if (live && live !== 'https://vesaent.com') throw new Error('Unexpected live verification origin');
      const origin = live || await server.start();
      browser = await chromium.launch({executablePath:process.env.CHROMIUM_PATH,headless:true,args:['--no-sandbox']});
      await new BrowserProof(browser, origin).prove();
    } finally {
      await browser?.close();
      await server.close();
    }
  }
}

BrowserProof.main().catch(error => {
  console.error(error);
  process.exitCode = 1;
});
