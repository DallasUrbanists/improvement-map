import { test, expect } from './fixture.js';
import { audit } from './audit.js';
import { PresentationTestServer, presentationBrowserInit } from '../fixtures/presentationServer.js';

async function installPresentationServer(page, server) {
  await page.route('**/*', async route => {
    const url = new URL(route.request().url());
    if (url.pathname.includes('/api/public-improvements/presentation')
      || ['images.test', 'streetmix.net'].includes(url.hostname)) return server.route(route);
    return route.fallback();
  });
  await page.addInitScript(presentationBrowserInit);
}

test('presentation setup shells stay separate from the regular workspace on a narrow phone', async ({ page }) => {
  const checkpoint = audit(page, test.info());
  await page.setViewportSize({ width: 320, height: 568 });

  await page.goto('/tv');
  await expect(page.getByRole('heading', { name: 'Present on TV' })).toBeVisible();
  await expect(page.locator('.map-workspace')).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Start presentation' })).toBeVisible();
  const setup = await checkpoint('presentation-tv-setup');
  if (setup) expect(setup.accessibility.filter(rule => rule.id === 'color-contrast')).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);

  await page.goto('/remote');
  await expect(page.getByRole('heading', { name: 'Connect to a presentation' })).toBeVisible();
  await expect(page.getByLabel('Presenter code')).toBeVisible();
  await expect(page.locator('.map-workspace')).toHaveCount(0);
  await checkpoint('presentation-remote-pairing');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);

  await page.goto('/audience');
  await expect(page.getByRole('heading', { name: 'Join the audience' })).toBeVisible();
  await expect(page.getByLabel('Audience viewing code')).toBeVisible();
  await expect(page.locator('.map-workspace')).toHaveCount(0);
  await checkpoint('presentation-audience-join');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);
});

test('audience view fits narrow and landscape layouts with clear top-corner controls', async ({ page, baseURL }) => {
  const server = new PresentationTestServer({ appOrigin: new URL(baseURL).origin });
  const checkpoint = audit(page, test.info());
  await installPresentationServer(page, server);

  // No idea is selected at pairing. Even in landscape the presenter must be
  // able to reach the idea picker instead of seeing an empty stage.
  // Keep the TV and remote connected when the audience joins. Navigating a
  // single page between roles aborts active sync requests in WebKit.
  const participantErrors = [];
  async function participant(path) {
    const device = await page.context().newPage();
    device.on('pageerror', error => participantErrors.push(error.message));
    await installPresentationServer(device, server);
    await device.setViewportSize({ width: 844, height: 390 });
    await device.goto(path);
    return device;
  }
  const tv = await participant('/tv');
  await tv.getByRole('button', { name: 'Start presentation' }).click();
  const presenterCode = await tv.locator('.tv-presenter-code').innerText();
  const remote = await participant('/remote');
  let catalogOffline = true;
  await remote.route('**/presentation/sessions/*/ideas?*', route => catalogOffline && route.request().method() === 'GET'
    ? route.fulfill({ status: 503, headers: { 'Access-Control-Allow-Origin': '*' }, json: { message: 'Catalog offline' } })
    : route.fallback());
  await remote.getByLabel('Presenter code').fill(presenterCode);
  await remote.getByRole('button', { name: 'Connect remote' }).click();
  const trigger = remote.getByRole('button', { name: 'Open remote menu' });
  await trigger.click();
  await expect(remote.getByRole('menuitem', { name: 'Controller' })).toBeFocused();
  await remote.keyboard.press('ArrowDown');
  await expect(remote.getByRole('menuitem', { name: 'Find ideas' })).toBeFocused();
  await remote.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await trigger.click();
  await remote.getByRole('menuitem', { name: 'Find ideas' }).click();
  await expect(remote.getByRole('button', { name: 'Retry loading ideas' })).toBeEnabled();
  await expect(remote.getByText('Loading ideas…')).toHaveCount(0);
  catalogOffline = false;
  await remote.getByRole('button', { name: 'Retry loading ideas' }).click();
  await remote.getByRole('button', { name: 'Present: Protected bike lane on Main Street' }).click();
  const audienceCode = await remote.evaluate(async () => (await import('/src/services/presentationSession.js')).presentationSession.credential.audienceCode);

  await page.bringToFront();
  await page.setViewportSize({ width: 844, height: 390 });
  await page.goto('/audience');
  await page.getByLabel('Audience viewing code').fill(audienceCode);
  await page.getByRole('button', { name: 'Join presentation' }).click();
  await expect(page.locator('[data-presentation-map="audience"]')).toHaveCount(1);
  await checkpoint('presentation-audience-landscape');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(845);
  const tabs = await page.locator('.audience-viewer-controls').boundingBox();
  const status = await page.locator('.audience-status-control').boundingBox();
  expect(tabs.x + tabs.width).toBeLessThanOrEqual(status.x + 2);

  await page.setViewportSize({ width: 320, height: 568 });
  await checkpoint('presentation-audience-narrow');
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(321);
  const controls = await page.locator('.audience-map-controls').boundingBox();
  const statusAfterResize = await page.locator('.audience-status-control').boundingBox();
  expect(controls.y).toBeGreaterThan(tabs.y + tabs.height);
  expect(controls.x + controls.width).toBeLessThan(statusAfterResize.x + 44);

  await page.getByRole('button', { name: 'Photos', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Photos', exact: true })).toHaveAttribute('aria-pressed', 'true');
  const title = await page.locator('.audience-photo .audience-idea-title').boundingBox();
  const photoControls = await page.locator('.audience-bottom-controls').boundingBox();
  expect(title.y + title.height).toBeLessThanOrEqual(photoControls.y);
  await page.screenshot({ path: test.info().outputPath('audience-photo-narrow.png') });
  await page.getByRole('button', { name: 'Next photo' }).click();
  let release;
  const hold = new Promise(resolve => { release = resolve; });
  await page.route('**/streetmix-thumbnail', async route => {
    await hold;
    await route.fallback();
  });
  await page.getByRole('button', { name: 'Show preview image' }).click();
  try {
    await expect(page.getByText('Loading Streetmix preview…')).toBeVisible();
    await expect(page.getByText('Streetmix preview image is unavailable.')).toHaveCount(0);
  } finally { release(); }
  await expect(page.getByRole('img', { name: 'Saved Streetmix design image' })).toBeVisible();
  const description = page.getByRole('button', { name: 'Description', exact: true });
  await description.click();
  await expect(description).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Return to presenter' }).click();
  await expect(page.getByRole('button', { name: 'Map', exact: true })).toHaveAttribute('aria-pressed', 'true');
  expect(participantErrors).toEqual([]);
});

test('a failed End request keeps the TV session available to retry', async ({ page, baseURL }) => {
  const server = new PresentationTestServer({ appOrigin: new URL(baseURL).origin });
  await installPresentationServer(page, server);
  let ends = 0;
  await page.route('**/presentation/sessions/*', route => {
    if (route.request().method() === 'DELETE' && ++ends === 1) return route.abort();
    return route.fallback();
  });
  await page.goto('/tv');
  await page.getByRole('button', { name: 'Start presentation' }).click();
  const end = page.getByRole('button', { name: 'End', exact: true });
  await end.click();
  await expect(page.getByRole('alert')).toContainText('could not confirm');
  await expect(page.locator('.tv-presenter-code')).toHaveText('01234');
  expect(await page.evaluate(() => Boolean(sessionStorage.getItem('presentation-active-v1')))).toBe(true);
  await end.click();
  await expect(page.getByRole('button', { name: 'Start presentation' })).toBeVisible();
  expect(ends).toBe(2);
  expect([...server.sessions.values()][0].status).toBe('ended');
  expect(await page.evaluate(() => sessionStorage.getItem('presentation-active-v1'))).toBeNull();
});
