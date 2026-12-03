'use strict';
/** PPM entry regression using an isolated loopback server and synthetic session.
 * Run with the repository's Playwright setup and optional CHROMIUM_PATH.
 */
const assert = require('node:assert/strict');
const fs = require('node:fs');
const http = require('node:http');
const path = require('node:path');
const { chromium } = require('playwright');

class PpmLaunchProof {
  static root = path.resolve(__dirname, '../../..');
  static session = { email: 'ppm-launch@vesa.invalid', name: 'PPM Launch QA',
    role: 'admin', userKey: 'ppm-launch', expiresAt: '2099-01-01T00:00:00.000Z' };

  /** Serve checkout bytes, never accessing worker storage or outside services. */
  static serve() {
    const mime = { '.html': 'text/html', '.js': 'application/javascript', '.css': 'text/css',
      '.webp': 'image/webp', '.svg': 'image/svg+xml', '.json': 'application/json' };
    return http.createServer((req, res) => {
      const route = new URL(req.url, 'http://127.0.0.1').pathname;
      const file = path.resolve(this.root, '.' + route + (route.endsWith('/') ? 'index.html' : ''));
      if (!file.startsWith(this.root + path.sep) || !fs.existsSync(file) || !fs.statSync(file).isFile()) {
        res.writeHead(404).end(); return;
      }
      res.setHeader('Content-Type', mime[path.extname(file)] || 'application/octet-stream');
      fs.createReadStream(file).pipe(res);
    });
  }

  /** Hold PPM's deferred controller so transient pre-script frames are observable.
   * One synthetic context per width; opening a training sample proves the intentional
   * editor transition still works without creating any production records.
   */
  static async check(browser, base, width) {
    const mobile = width < 500;
    const context = await browser.newContext({ viewport: { width, height: 844 }, isMobile: mobile,
      hasTouch: mobile, serviceWorkers: 'block' });
    try {
      await context.addInitScript(session => {
        if (location.pathname === '/apps/') {
          localStorage.setItem('vesa.appcentre.session.v1', JSON.stringify(session));
        }
        if (location.pathname !== '/apps/ppm/') return;
        window.ppmLaunchFrames = [];
        const sample = () => {
          const editor = document.querySelector('.app-shell .topbar');
          const home = document.querySelector('#homeScreen [data-command="new"]');
          const shown = el => !!el && el.getBoundingClientRect().height > 0 &&
            getComputedStyle(el).visibility === 'visible';
          if (editor) window.ppmLaunchFrames.push({ editor: shown(editor), home: shown(home) });
          if (!shown(home)) requestAnimationFrame(sample);
        };
        requestAnimationFrame(sample);
      }, this.session);
      const page = await context.newPage();
      const navigations = [], errors = [];
      page.on('pageerror', error => errors.push(error.message));
      page.on('framenavigated', frame => {
        if (frame === page.mainFrame()) navigations.push(new URL(frame.url()).pathname);
      });
      await page.route('**/apps/ppm/workspace.js?*', async route => {
        await new Promise(resolve => setTimeout(resolve, 700));
        await route.continue();
      });
      await page.goto(base + '/apps/');
      navigations.length = 0;
      const link = page.locator('[data-app-id="ppm"] .app-tile-open');
      assert.equal(await link.getAttribute('href'), '/apps/ppm/');
      if (mobile) await link.tap(); else await link.click();
      await page.locator('#homeScreen [data-command="new"]').waitFor();
      await page.waitForFunction(() => window.ppmLaunchFrames.at(-1)?.home === true);
      const frames = await page.evaluate(() => window.ppmLaunchFrames);
      assert.ok(frames.some(frame => !frame.home), 'test sampled pre-Home rendering');
      assert.ok(frames.every(frame => !frame.editor), 'editor never paints before Home');
      assert.deepEqual(navigations, ['/apps/ppm/']);
      assert.equal(context.pages().length, 1);
      await page.locator('#homeScreen [data-command="demo"]').click();
      await page.locator('.app-shell .topbar').waitFor();
      assert.ok(await page.locator('#trainingBanner').isVisible());
      assert.deepEqual(errors, []);
      console.log('PPM HOME FIRST PASS', width, 'frames=' + frames.length);
    } finally {
      await context.close();
    }
  }

  /** Own the test server and browser lifecycle even when an assertion fails. */
  static async run() {
    const server = this.serve();
    await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
    let browser;
    try {
      browser = await chromium.launch({ executablePath: process.env.CHROMIUM_PATH || undefined,
        args: ['--no-sandbox', '--disable-dev-shm-usage'] });
      const base = 'http://127.0.0.1:' + server.address().port;
      for (const width of [320, 390, 1440]) await this.check(browser, base, width);
    } finally {
      await browser?.close();
      await new Promise(resolve => server.close(resolve));
    }
  }
}

PpmLaunchProof.run().catch(error => { console.error(error); process.exitCode = 1; });
