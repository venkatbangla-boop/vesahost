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
    await page.locator('#formulaSearch').waitFor();
    assert.equal(await page.locator('#calculatorTitle').textContent(), NAMES[locale]);
    assert.equal(new URL(page.url()).pathname, ROUTE);
    assert.equal(await page.locator('.vesa-workspace').count(), 1, 'single calculator shell');
  }

  /** Select a formula by its title, without relying on internal state. */
  async select(page, definition) {
    const search = page.locator('#formulaSearch');
    await search.fill(definition.title);
    const card = page.locator(`[data-formula-id="${definition.id}"]`);
    await card.waitFor();
    await card.click();
    assert.ok((await page.locator('#formulaTitle').innerText()).includes(definition.title));
  }

  /** Exercise the visible example, submit it, and compare all result rows. */
  async runExample(page, definition) {
    await this.select(page, definition);
    await page.locator('#formulaExample').click();
    for (const field of definition.fields) {
      if (field.visibleWhen && definition.sample.inputs[field.visibleWhen.key] !== field.visibleWhen.value) continue;
      await page.locator(`#formulaForm [name="${field.key}"]`).waitFor();
    }
    await page.locator('#formulaCalculate').click();
    const expected = Array.isArray(definition.sample.expected) ? definition.sample.expected : [definition.sample.expected];
    const rows = page.locator('#formulaResults [data-result-value]');
    await rows.first().waitFor();
    assert.equal(await rows.count(), expected.length, `#${definition.id} on-screen result count`);
    for (const [i,value] of expected.entries()) {
      const observed = Number(await rows.nth(i).getAttribute('data-result-value'));
      assert.ok(Number.isFinite(observed) && Math.abs(observed - value) <= Math.max(0.0051, Math.abs(value)*1e-10),
        `#${definition.id}: expected ${value}, got ${observed}`);
    }
    assert.ok((await page.locator('#formulaExpression').innerText()).trim());
  }

  /** Mobile layout regressions fail for horizontal page overflow. */
  async geometry(page, width) {
    const dimensions = await page.evaluate(() => [document.documentElement.scrollWidth, document.body.scrollWidth]);
    assert.ok(dimensions.every(value => value <= width + 1),
      `viewport ${width}px, rendered widths: ${dimensions}`);
  }

  /** Check mode, pagination, empty searches and the alternate GSM workflow. */
  async controls(page, registry) {
    const search = page.locator('#formulaSearch');
    const quick = page.locator('[data-formula-mode="quick"]');
    const all = page.locator('[data-formula-mode="all"]');
    await search.fill('');
    await quick.click();
    assert.equal(await quick.getAttribute('aria-pressed'), 'true');
    for (const card of await page.locator('[data-formula-id]').all()) {
      const id = Number(await card.getAttribute('data-formula-id'));
      assert.equal(registry.find(formula => formula.id === id).mode, 'quick');
    }
    await all.click();
    const first = await page.locator('#formulaList [data-formula-id]').first().getAttribute('data-formula-id');
    await page.locator('#formulaNext').click();
    assert.notEqual(await page.locator('#formulaList [data-formula-id]').first().getAttribute('data-formula-id'), first);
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
    await page.locator('#formulaCalculate').click();
    const results = page.locator('#formulaResults [data-result-value]');
    await results.first().waitFor();
    assert.ok(Math.abs(Number(await results.first().getAttribute('data-result-value')) - 67.81149494976426) < 1e-9);
    await page.locator('#formulaReset').click();
    assert.ok(!await page.locator('#formulaResults').isVisible());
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

  /** Verify production entry controls, both CBM directions and reused app math with synthetic values. */
  async quickDesk(page) {
    const desk = page.locator('#quickDesk');
    const result = desk.locator('.quick-result strong');
    const button = action => desk.locator(`[data-quick-action="${action}"]`);
    const field = (key, index = 0) => desk.locator(`input[name="${key}"]`).nth(index);
    const enter = async (values, index = 0) => {
      for (const [key, value] of Object.entries(values)) await field(key,index).fill(String(value));
    };
    const calc = () => desk.getByRole('button',{name:'Calculate',exact:true}).click();
    await desk.waitFor();
    await enter({length:60,width:40,height:30,count:100});
    await calc();
    assert.equal(await result.textContent(),'7.2 m³');
    await button('add').click();
    await enter({length:20,width:10,height:10,count:2},1);
    await desk.locator('select[name="unit"]').nth(1).selectOption('in');
    await calc();
    assert.equal(await result.textContent(),'7.265548 m³');
    await button('remove').click();
    assert.equal(await result.count(),0,'changing row composition clears stale results');
    await button('reverse').click();
    await button('example').click();
    assert.equal(await result.textContent(),'111 ctns');
    await field('budget').fill('0.072');
    await calc();
    assert.equal(await result.textContent(),'1 ctns','exact equality includes one carton');
    await field('budget').fill('0.0719');
    await calc();
    assert.equal(await result.textContent(),'0 ctns','volume below one carton is zero');
    await field('height').fill('0');
    await calc();
    assert.equal(await result.count(),0);
    assert.match(await desk.locator('.quick-error').innerText(),/Check/);
    for (const [tool, expected] of [['fabric','1555.2000 kg'],['invoice','3725.50'],['target','470 pcs']]) {
      await desk.locator(`[data-quick-tool="${tool}"]`).click();
      await button('example').click();
      assert.equal(await result.textContent(),expected,tool);
    }
    await field('good').fill('2450');
    await calc();
    assert.equal(await result.textContent(),'50 pcs');
    assert.match(await desk.locator('.quick-result').innerText(),/Above target/i);
    await button('reset').click();
    assert.equal(await field('good').inputValue(),'');
    assert.equal(await result.count(),0);
    await desk.locator('[data-quick-tool="carton"]').click();
  }

  /** Cover every formula in Chromium and targeted phone/localized states. */
  async prove() {
    const registry = [...textile,...apparel];
    const desktop = await this.context(1440);
    try {
      await this.directory(desktop.page, 'en');
      await this.quickDesk(desktop.page);
      for (const definition of registry) await this.runExample(desktop.page, definition);
      await this.controls(desktop.page, registry);
      await this.privacy(desktop.page, desktop.activity, registry.find(row => row.id === 30));
      await this.geometry(desktop.page, 1440);
      assert.deepEqual(desktop.errors, []);
    } finally {
      await desktop.context.close();
    }
    for (const [width,locale] of [[320,'ta'],[390,'bn'],[390,'hi'],[390,'es']]) {
      const mobile = await this.context(width, locale);
      try {
        await this.directory(mobile.page, locale);
        if (width === 320) await this.quickDesk(mobile.page);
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
    console.log('PASS 80 Chromium formula examples, privacy and empty input, four mobile locales, all 21 existing routes, and representative PPM/AQL/TNA workflows');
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
