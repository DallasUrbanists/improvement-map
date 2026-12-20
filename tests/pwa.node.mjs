// node --test tests/pwa.node.mjs
// This needs a real production worker. The deterministic UX suite blocks workers.
import assert from 'node:assert/strict';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync } from 'node:fs';
import { createServer } from 'node:http';
import path from 'node:path';
import test from 'node:test';
import { chromium } from 'playwright';
import { build, loadConfigFromFile } from 'vite';

const origin = 'http://127.0.0.1:5264';
const types = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2' };

async function checkFonts(page) {
  const missing = await page.evaluate(async () => {
    const fonts = ['300', '400', '500', '700', 'italic 400', 'italic 500', 'italic 700'].map(weight => weight + ' 16px Roboto');
    fonts.push('900 16px "Font Awesome 6 Free"');
    const failed = [];
    for (const font of fonts) {
      const faces = await document.fonts.load(font);
      if (!faces.length || faces.some(face => face.status !== 'loaded')) failed.push(font);
    }
    return failed;
  });
  assert.deepEqual(missing, []);
}

test('offline controls survive unavailable gallery assets and recover the examples later', async t => {
  mkdirSync('test-results', { recursive: true });
  const output = mkdtempSync(path.resolve('test-results/pwa-'));
  const outDir = path.join(output, 'site');
  // Exclude the developer's .env and do not regenerate their source token files.
  Object.assign(process.env, { VITE_API_BASE_URL: '/mock', VITE_API_KEY: '', VITE_FIREBASE_API_KEY: '', VITE_RECAPTCHA_SITE_KEY: '', VITE_GOOGLE_MAPS_API_KEY: '' });
  const { config } = await loadConfigFromFile({ command: 'build', mode: 'production' }, 'vite.config.js');
  await build({
    ...config, configFile: false, envDir: output, base: '/', logLevel: 'warn',
    plugins: config.plugins.filter(plugin => plugin.name !== 'design-tokens-generator'),
    build: { ...config.build, outDir },
  });
  t.diagnostic('Local PWA screenshots: ' + output);
  const files = new Set(readdirSync(outDir, { recursive: true }).map(file => file.replaceAll('\\', '/')));
  const fixtures = [...files].filter(file => file.startsWith('assets/diagram-') && file.endsWith('.js'));
  assert.equal(fixtures.length, 5);
  const missed = new Set();
  let omitExamples = true;
  const server = createServer((req, res) => {
    res.setHeader('Content-Security-Policy', "default-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:");
    res.setHeader('Cache-Control', 'no-store');
    if (req.method !== 'GET' || req.headers.host !== '127.0.0.1:5264') return res.writeHead(403).end();
    const file = new URL(req.url, origin).pathname.slice(1) || 'index.html';
    if (omitExamples && fixtures.includes(file)) {
      missed.add(file);
      if (file === fixtures[0]) {
        // A static host may rewrite missing assets to the SPA entry.
        return res.writeHead(200, { 'Content-Type': 'text/html' }).end('<!DOCTYPE html>');
      }
      return res.writeHead(503).end();
    }
    if (!files.has(file) || !types[path.extname(file)]) return res.writeHead(404).end();
    res.writeHead(200, { 'Content-Type': types[path.extname(file)] });
    res.end(readFileSync(path.join(outDir, file)));
  });
  await new Promise((resolve, reject) => server.once('error', reject).listen(5264, '127.0.0.1', resolve));
  t.after(() => server.close());
  const browser = await chromium.launch({ args: ['--host-resolver-rules=MAP * ~NOTFOUND, EXCLUDE 127.0.0.1'] });
  t.after(() => browser.close());
  const context = await browser.newContext({ viewport: { width: 393, height: 727 } });
  await context.route('**/*', route => new URL(route.request().url()).origin === origin ? route.continue() : route.abort());
  await context.addInitScript(() => {
    localStorage.setItem('improvement_map_announcements_v1', JSON.stringify({ version: 1, initialized: true, skipWelcome: true, acknowledged: '5.3.0' }));
  });
  const page = await context.newPage();
  page.setDefaultTimeout(60000);
  await page.goto(origin);
  await page.waitForFunction(() => navigator.serviceWorker.controller);
  await page.waitForFunction(() => document.querySelector('.new-idea-fab'));
  await checkFonts(page);
  await page.screenshot({ path: path.join(output, 'online.png') });
  assert.deepEqual([...missed].sort(), [...fixtures].sort());
  await context.setOffline(true);
  await page.reload();
  await page.getByRole('button', { name: 'New', exact: true }).waitFor();
  await checkFonts(page);
  await page.screenshot({ path: path.join(output, 'offline.png') });
  await page.getByRole('button', { name: 'New', exact: true }).click();
  await page.getByLabel('Latitude, longitude').waitFor();
  await page.screenshot({ path: path.join(output, 'offline-pin.png') });
  omitExamples = false;
  await context.setOffline(false);
  await page.waitForFunction(async files => {
    const cache = await caches.open('diagram-fixtures-v1');
    return (await Promise.all(files.map(file => cache.match('/' + file)))).every(Boolean);
  }, fixtures);
  await context.setOffline(true);
  await page.goto(origin + '/test');
  await page.getByRole('heading', { name: 'Location diagram', exact: true }).waitFor();
  await page.screenshot({ path: path.join(output, 'offline-gallery.png') });
});
