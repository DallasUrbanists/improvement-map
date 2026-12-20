// Exercise the production-only diagram path after a local Vite build.
// Run: node tests/submission-build.mjs [build-directory]
// All third-party requests, app API calls and uploads terminate in this test.
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
import { preview } from 'vite';
import { chromium, webkit, devices, expect } from '@playwright/test';

const output = 'test-results/submission-build';
await mkdir(output, { recursive: true });
const server = await preview({
  configFile: false,
  build: { outDir: process.argv[2] || 'dist' },
  preview: { host: '127.0.0.1', port: 5261, strictPort: true, open: false },
});
const origin = 'http://127.0.0.1:5261';
const path = '/api/public-improvements/suggestions';
const location = { latitude: 32.7842, longitude: -96.7856, address: 'Test crossing' };
const details = 'Add a shaded crossing by the library.';
const draft = {
  step: 4, details, location, author: { name: 'Test contributor', email: 'audit@example.invalid' },
  photos: [{ id: 'one', name: 'crossing.png', caption: 'Original picture',
    dataUrl: 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR4nGNIabP/DwAEpAIpZcAfuAAAAABJRU5ErkJggg==' }],
};
const roads = [20, 60, 80, 100].map((meters, index) => ({
  type: 'way', id: index + 1, tags: { highway: 'residential', name: 'Street ' + index },
  geometry: [-.006, .006].map(offset => ({ lat: location.latitude + meters / 111195, lon: location.longitude + offset })),
}));

async function exercise(browser, device, scenario) {
  const context = await browser.newContext({ ...devices[device], serviceWorkers: 'block', reducedMotion: 'reduce' });
  const posts = [], uploads = [], errors = [], overpass = [], signed = [];
  const page = await context.newPage();
  page.on('pageerror', error => errors.push(error.message));
  const cors = { 'access-control-allow-origin': '*', 'access-control-allow-headers': '*', 'access-control-allow-methods': 'GET, POST, PUT, OPTIONS' };
  await context.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    const json = (data, status = 200) => route.fulfill({ headers: cors, status, json: data });
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: cors });
    if (url.pathname.endsWith('/api/interpreter')) {
      overpass.push(url.hostname);
      if (scenario === 'stalled' || (scenario === 'slow-primary' && overpass.length === 1)) return;
      if (scenario === 'unavailable' || scenario === 'manual' || overpass.length === 1) return json({}, 503);
      return json({ elements: roads });
    }
    if (url.pathname === path + '/upload-url') {
      const { filename } = request.postDataJSON();
      signed.push(filename);
      return json({ data: { uploadUrl: 'https://upload.invalid/' + filename, publicUrl: 'https://images.invalid/' + filename } });
    }
    if (url.hostname === 'upload.invalid' && request.method() === 'PUT') {
      uploads.push([url.pathname, request.headers()['content-type']]);
      return route.fulfill({ status: 200, headers: cors });
    }
    if (url.pathname === '/api/assist/summarize') {
      if (scenario === 'stalled') return;
      return json({}, 503);
    }
    if (url.pathname === path) {
      if (request.method() === 'GET') return json({ data: [] });
      posts.push(request.postDataJSON());
      return scenario === 'unknown' ? route.abort('failed') : json({ data: { id: 123 } });
    }
    if (url.origin === origin && request.method() === 'GET' && !url.pathname.startsWith('/api/')) return route.continue();
    return route.abort('blockedbyclient');
  });
  await context.addInitScript(draft => {
    // WebKit omits Blob bytes in intercepted Playwright requests. Inspect the
    // body at dispatch too, and still require the matching PUT on the wire.
    const send = window.fetch;
    window.uploadSizes = [];
    window.fetch = function (input, init) {
      if (init?.method === 'PUT') window.uploadSizes.push(init.body?.size);
      if (init?.method === 'PUT' && init.body?.type === 'image/svg+xml') window.uploadedDiagram = init.body.text();
      return send.call(this, input, init);
    };
    localStorage.setItem('improvement_map_announcements_v1', JSON.stringify({ version: 1, initialized: true, skipWelcome: true, acknowledged: '5.3.0' }));
    if (draft) localStorage.setItem('improvement_map_wizard_draft_v1', JSON.stringify(draft));
    else Object.defineProperty(navigator, 'geolocation', { configurable: true, value: {
      getCurrentPosition: (_, reject) => reject({ code: 1, message: 'Permission denied' }),
    } });
  }, scenario === 'manual' ? null : scenario === 'damaged' ? {
    ...draft, photos: [...draft.photos, { id: 'two', dataUrl: 'data:image/webp;base64,YQ==' }],
  } : draft);
  try {
    await page.goto(origin + (scenario === 'manual' ? '/?view=map' : '/submit'), { waitUntil: 'domcontentloaded', timeout: 60000 });
    if (scenario === 'manual') {
      // Start from an empty browser. Google Maps is blocked by the route
      // firewall, GPS is denied and both diagram providers will return 503.
      await page.getByRole('button', { name: 'New', exact: true }).click();
      const dialog = page.getByRole('dialog', { name: 'Set your location' });
      await dialog.getByRole('button', { name: 'Use my location' }).click({ timeout: 30000 });
      await expect(dialog.getByRole('status')).toContainText('location is unavailable');
      await dialog.getByRole('textbox', { name: 'Latitude, longitude' }).fill('32.7842, -96.7856');
      await dialog.getByRole('button', { name: 'Set pin and continue' }).click();
      await page.getByRole('button', { name: 'Skip photos', exact: true }).click();
      await page.locator('#input-details').fill(details);
      await page.getByTestId('step-three-navigation').getByRole('button', { name: 'Next' }).click();
      await page.locator('#input-author-name').fill(draft.author.name);
      await page.locator('#input-author-email').fill(draft.author.email);
    }
    await page.getByTestId('step-four-navigation').getByRole('button', { name: 'Submit', exact: true }).click();
    const success = page.getByRole('heading', { name: 'Submission complete!' });
    if (scenario === 'damaged') {
      await expect(page.getByRole('status').filter({ hasText: 'Photo 2 could not be restored' })).toBeVisible({ timeout: 30000 });
      assert.deepEqual({ signed, uploads, overpass, posts, errors }, { signed: [], uploads: [], overpass: [], posts: [], errors: [] });
      assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('improvement_map_wizard_draft_v1'))?.photos.length), 2);
      console.log(device, scenario, 'passed');
      return;
    }
    if (scenario === 'unknown') {
      await expect.poll(() => posts.length, { timeout: 45000 }).toBe(1);
      await expect(page.getByRole('heading', { name: 'Submission unconfirmed' })).toBeVisible({ timeout: 15000 });
      await expect(page.getByText(/Check Browse before retrying/)).toBeVisible();
      await expect(success).toHaveCount(0);
      assert.equal(await page.evaluate(() => JSON.parse(localStorage.getItem('improvement_map_wizard_draft_v1'))?.details), details);
    } else {
      await expect(success).toBeVisible({ timeout: 45000 });
      assert.equal(await page.evaluate(() => localStorage.getItem('improvement_map_wizard_draft_v1')), null);
    }
    assert.deepEqual(errors, []);
    assert.equal(posts.length, 1);
    assert.deepEqual(posts[0].location, scenario === 'manual' ? { ...location, address: '32.7842, -96.7856' } : location);
    assert.equal(posts[0].content.details, details);
    assert.equal(posts[0].content.summary, details);
    if (scenario === 'manual') {
      await expect(page.getByText(/map preview was unavailable/)).toBeVisible();
      assert.equal(overpass.length, 2);
      assert.equal(posts[0].content.photos, undefined);
      assert.deepEqual({ signed, uploads }, { signed: [], uploads: [] });
      console.log(device, scenario, 'passed');
      return;
    }
    assert.equal(posts[0].content.photos.at(-1).caption, 'Original picture');
    assert.equal(uploads.at(-1)[1], 'image/png');
    const sizes = await page.evaluate(() => window.uploadSizes);
    assert.equal(sizes.length, uploads.length);
    assert.ok(sizes.every(length => length > 0));
    if (scenario === 'unavailable' || scenario === 'stalled') {
      assert.equal(overpass.length, 2);
      await expect(page.getByText(/map preview was unavailable/)).toBeVisible();
      assert.equal(uploads.length, 1);
      assert.equal(posts[0].content.photos.length, 1);
    } else {
      assert.equal(overpass.length, 2);
      assert.equal(uploads.length, 2);
      assert.equal(uploads[0][1], 'image/svg+xml');
      assert.match(await page.evaluate(() => window.uploadedDiagram), /<svg xmlns="http:\/\/www\.w3\.org\/2000\/svg"/);
      assert.equal(posts[0].content.photos[0].url, 'https://images.invalid/location-diagram.svg');
      assert.equal(posts[0].content.photos[0].caption, 'Location diagram');
    }
    if (scenario === 'unavailable') {
      await page.getByRole('button', { name: 'View idea' }).click();
      await expect(page.getByRole('complementary', { name: 'Idea details' })).toContainText(details);
    }
    console.log(device, scenario, 'passed');
  } finally {
    await page.screenshot({ path: output + '/' + device.replaceAll(' ', '-') + '-' + scenario + '.png', scale: 'css' });
    await context.close();
  }
}

try {
  for (const [engine, device] of [[chromium, 'Pixel 5'], [webkit, 'iPhone 13']]) {
    const browser = await engine.launch();
    try {
      for (const scenario of ['manual', 'damaged', 'unavailable', 'fallback', 'slow-primary', 'stalled', 'unknown']) {
        await exercise(browser, device, scenario);
      }
    } finally { await browser.close(); }
  }
} finally { await server.close(); }
