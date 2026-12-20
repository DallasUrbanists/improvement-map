import { test, expect } from '@playwright/test';

const cases = [
  { id: 'screens-create-idea--submission-pending-preview', heading: 'Submitting Your Idea...', pending: true },
  { id: 'screens-create-idea--submission-failure-preview', heading: 'Submission Failed' },
  { id: 'screens-create-idea--submission-success-preview', heading: 'Submission complete!' },
  { id: 'components-media-streetmixpanel--pending-generation-preview', text: 'Creating design… About a minute.' },
  { id: 'components-media-streetmixpanel--expired-selection-preview', text: 'Street selection expired.' },
  { id: 'components-media-streetmixpanel--unauthorized-replacement-preview', text: 'Only the author or staff can confirm a replacement.' },
];

test('workflow previews settle without autoplay and survive remounting', async ({ page, context, baseURL }, info) => {
  test.setTimeout(180000);
  const blocked = [];
  const origin = new URL(baseURL).origin;
  await context.route('**/*', route => {
    const request = route.request(), url = new URL(request.url());
    if (url.origin === origin && ['GET', 'HEAD'].includes(request.method())) return route.continue();
    blocked.push(`${request.method()} ${url.origin}${url.pathname}`);
    return route.abort('blockedbyclient');
  });
  await page.addInitScript(() => {
    for (const method of ['getItem', 'setItem', 'removeItem']) {
      const original = Storage.prototype[method];
      Storage.prototype[method] = function (key, ...args) {
        if (String(key).startsWith('improvement_map_')) throw Error('Story attempted application storage access');
        return original.call(this, key, ...args);
      };
    }
    Storage.prototype.clear = () => { throw Error('Story attempted to clear browser storage'); };
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: {
      getCurrentPosition() { throw Error('Story requested location'); },
      watchPosition() { throw Error('Story requested location'); },
    } });
  });
  const captured = new Set();
  const pageErrors = [];
  page.on('pageerror', error => pageErrors.push(error.message));
  for (const scenario of [...cases, cases[0], cases[3]]) {
    await page.goto(`iframe.html?id=${scenario.id}&viewMode=story&embed=true&globals=theme:${info.project.use.colorScheme}`);
    const surface = scenario.heading ? page.locator('.submission-status-panel') : page.getByRole('dialog', { name: 'Streetmix' });
    if (scenario.heading) await expect(surface.getByRole('heading', { name: scenario.heading })).toBeVisible({ timeout: 30000 });
    else {
      await expect(surface.getByText(scenario.text)).toBeVisible({ timeout: 30000 });
      await expect(surface.getByText('Loading Streetmix…')).toHaveCount(0, { timeout: 30000 });
      if (scenario.id.includes('expired-selection')) await expect(surface.getByRole('button', { name: 'Start again' })).toBeEnabled();
    }
    if (scenario.pending) await expect(surface.getByRole('progressbar', { name: 'Submission progress' })).toHaveAttribute('value', '85', { timeout: 30000 });
    // Exercise the first workflow poll before checking the pending preview.
    if (scenario.id === 'components-media-streetmixpanel--pending-generation-preview') {
      await page.waitForTimeout(2500);
      await expect(surface.getByText(scenario.text)).toBeVisible();
    }
    await page.evaluate(() => document.fonts.ready);
    const first = await surface.screenshot({ animations: 'disabled', caret: 'hide' });
    await page.waitForTimeout(600);
    const second = await surface.screenshot({ animations: 'disabled', caret: 'hide' });
    if (scenario.heading) await expect(surface.getByRole('heading', { name: scenario.heading })).toBeVisible();
    else await expect(surface.getByText(scenario.text)).toBeVisible();
    const difference = await page.evaluate(async ({ before, after }) => {
      const load = value => new Promise((resolve, reject) => {
        const image = new Image();
        image.onload = () => resolve(image);
        image.onerror = reject;
        image.src = `data:image/png;base64,${value}`;
      });
      const [a, b] = await Promise.all([load(before), load(after)]);
      if (a.width !== b.width || a.height !== b.height) return Infinity;
      const canvas = document.createElement('canvas');
      canvas.width = a.width; canvas.height = a.height;
      const ctx = canvas.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(a, 0, 0); const firstPixels = ctx.getImageData(0, 0, a.width, a.height).data;
      ctx.clearRect(0, 0, a.width, a.height);
      ctx.drawImage(b, 0, 0); const secondPixels = ctx.getImageData(0, 0, b.width, b.height).data;
      let changed = 0;
      for (let i = 0; i < firstPixels.length; i += 4) {
        if (Math.max(...[0, 1, 2, 3].map(n => Math.abs(firstPixels[i + n] - secondPixels[i + n]))) > 20) changed++;
      }
      return changed;
    }, { before: first.toString('base64'), after: second.toString('base64') });
    if (difference > 16) {
      await info.attach(`${scenario.id}-first.png`, { body: first, contentType: 'image/png' });
      await info.attach(`${scenario.id}-second.png`, { body: second, contentType: 'image/png' });
    }
    expect(difference, `${scenario.id} should remain visually stable`).toBeLessThanOrEqual(16);
    if (!captured.has(scenario.id)) {
      await info.attach(`${scenario.id}-candidate.png`, { body: first, contentType: 'image/png' });
      captured.add(scenario.id);
    }
  }
  // Switch stories in the same preview document so fixture resets and
  // teleported overlays are exercised without a full-page navigation.
  const selectStory = id => page.evaluate(storyId => window.__STORYBOOK_PREVIEW__.onSetCurrentStory({ storyId }), id);
  await selectStory(cases[1].id);
  await expect(page.getByRole('heading', { name: 'Submission Failed' })).toBeVisible({ timeout: 30000 });
  await expect(page.getByRole('dialog', { name: 'Streetmix' })).toHaveCount(0);
  await selectStory(cases[0].id);
  await expect(page.getByRole('progressbar', { name: 'Submission progress' })).toHaveAttribute('value', '85', { timeout: 30000 });
  await expect(page.getByRole('heading', { name: 'Submission Failed' })).toHaveCount(0);
  expect(blocked, 'Catalog attempted external traffic or a write request').toEqual([]);
  expect(pageErrors).toEqual([]);
});
