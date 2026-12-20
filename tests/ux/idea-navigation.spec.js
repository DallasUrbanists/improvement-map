import { test, expect, draftKey } from './fixture.js';

const tray = page => page.getByRole('dialog', { name: 'Browse ideas', exact: true });
const detail = page => page.getByRole('complementary', { name: 'Idea details', exact: true });
async function ready(page) { await expect(detail(page)).not.toHaveAttribute('aria-busy', 'true'); }
async function bookmarks(page) {
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('link', { name: 'Saved ideas', exact: true }).click();
}
async function mapState(page) {
  return page.evaluate(async () => {
    const { sharedBrowseMap } = await import('/src/services/sharedBrowseMap.js');
    const map = sharedBrowseMap.value.map;
    return { center: map.getCenter().toJSON(), zoom: map.getZoom(), type: map.getMapTypeId(), gestures: map.get('gestureHandling') };
  });
}

test('saved panels leave the map usable on desktop and mobile', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await page.goto('/?view=list');
  await expect(page.getByRole('button', { name: 'Zoom in' })).toHaveCount(0);
  await expect(page.locator('.workspace-backdrop')).toHaveCount(0);
  await expect.poll(async () => (await mapState(page)).gestures).toBe('greedy');
  await mapState(page);
  await bookmarks(page);
  await expect(page.getByRole('button', { name: 'Zoom in' })).toHaveCount(0);
  await page.setViewportSize({ width: 360, height: 800 });
  await expect(page.getByRole('button', { name: 'Zoom in' })).toHaveCount(0);
  await expect.poll(async () => (await mapState(page)).gestures).toBe('greedy');
  await page.getByRole('dialog', { name: 'Saved ideas', exact: true }).getByRole('button', { name: 'Close', exact: true }).click();
  await expect(tray(page)).toBeVisible();
});

test('search reveals the map, keeps list position, and tray exits are explicit', async ({ page }) => {
  await page.goto('/?view=list');
  await tray(page).locator('.floating-modal__content').evaluate(el => { el.scrollTop = 200; });
  await page.getByRole('textbox', { name: 'Search address or neighborhood' }).fill('Main');
  await page.getByRole('button', { name: 'Go to Searched address, Dallas, TX' }).click();
  await expect(page).toHaveURL(/view=map/);
  expect((await mapState(page)).center).toEqual({ lat: 32.81, lng: -96.76 });
  await page.getByRole('button', { name: 'List', exact: true }).click();
  await expect.poll(() => tray(page).locator('.floating-modal__content').evaluate(el => el.scrollTop)).toBe(200);
  await bookmarks(page);
  await page.getByRole('dialog', { name: 'Saved ideas', exact: true }).getByRole('button', { name: 'Close', exact: true }).click();
  await expect(tray(page)).toBeVisible();
  await tray(page).getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page).toHaveURL(/view=map/);
  await page.getByRole('button', { name: 'List', exact: true }).click();
  await expect(tray(page)).toBeVisible();
  await tray(page).getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page).toHaveURL(/view=map/);
  await page.getByRole('button', { name: 'List', exact: true }).click();
  await tray(page).getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page).toHaveURL(/view=map/);
});

test('Submit retains content, refresh keeps its step, and browser navigation returns there', async ({ page }) => {
  await page.goto('/?view=list');
  await tray(page).getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('button', { name: 'New', exact: true }).click();
  await expect(page.getByTestId('pin-and-continue')).toBeVisible();
  await page.getByTestId('pin-and-continue').click();
  await expect(page.getByRole('dialog', { name: 'Attach photos' })).toBeVisible();
  // Blocking photos deliberately excludes the menu; route/history changes still preserve the draft origin.
  await page.evaluate(async () => { const { default: router } = await import('/src/router/index.js'); await router.push('/bookmarks'); });
  await page.getByRole('dialog', { name: 'Saved ideas', exact: true }).getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Attach photos' })).toBeVisible();
  await page.reload();
  await expect(page.getByRole('dialog', { name: 'Attach photos' })).toBeVisible();
  await page.getByRole('dialog', { name: 'Attach photos', exact: true }).getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('button', { name: 'New', exact: true }).click();
  await expect(page.getByTestId('pin-and-continue')).toBeVisible();
  const draft = await page.evaluate(key => JSON.parse(localStorage.getItem(key)), draftKey);
  expect(draft.details).toContain('Improve safety');
});

test('My actions is a Details origin and Escape dismisses the inner layer first', async ({ page }) => {
  await page.addInitScript(() => {
    localStorage.setItem('improvement_map_actions_v1', JSON.stringify({ version: 1, saved: { a: { action: { key: 'a', summary: 'Contact the city', instructions: '', reason: '', sourceUrl: '' }, suggestionId: '2', suggestionSummary: 'Suggestion 2', savedAt: new Date().toISOString() } }, hidden: {}, generated: {} }));
  });
  await page.goto('/my-actions');
  await page.getByRole('link', { name: 'Suggestion 2', exact: true }).click();
  await ready(page);
  await expect(page.getByRole('button', { name: 'Photos', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.getByRole('button', { name: 'Open photo 1: Crossing photo 1' }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog', { name: 'Photo preview' })).not.toBeVisible();
  await expect(detail(page)).toBeVisible();
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('button', { name: 'Menu', exact: true })).toHaveAttribute('aria-expanded', 'false');
  await expect(detail(page)).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page).toHaveURL('/my-actions');
  await page.goto('/suggestion/2');
  await ready(page);
  await page.getByRole('button', { name: 'Close idea', exact: true }).click();
  await expect(page).toHaveURL(/view=map/);
});

test('map failures, unsupported GPS, and broken thumbnails still allow bookmarks', async ({ page }) => {
  await page.route('https://invalid.test/missing.png', route => route.fulfill({ status: 404, contentType: 'text/plain', body: 'Not found' }));
  await page.addInitScript(() => {
    window.google.maps.Map = class { constructor() { throw Error('Maps unavailable'); } };
    Object.defineProperty(navigator, 'geolocation', { value: undefined, configurable: true });
    window.__ux.items = [{ id: 'long', creationDate: '2026-10-01', emoji: '🌳', content: { summary: 'A very long idea summary '.repeat(10), photos: [{ url: 'https://invalid.test/missing.png' }] }, location: { address: 'A very long street name '.repeat(10) } }];
  });
  await page.goto('/?view=list');
  await page.getByRole('tab', { name: 'Nearby', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Dismiss', exact: true })).toBeVisible();
  await expect(page.getByRole('tab', { name: 'Newest', exact: true })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByRole('tab', { name: 'Nearby', exact: true })).toHaveAttribute('aria-selected', 'false');
  await page.getByRole('button', { name: 'Dismiss', exact: true }).click();
  await expect(page.getByText('Your location is unavailable. Showing newest ideas.', { exact: true })).toHaveCount(0);
  await expect(page.locator('.idea-thumbnail-fallback')).toHaveText('🌳');
  await page.getByRole('button', { name: 'Bookmark idea', exact: true }).click();
  await bookmarks(page);
  await expect(page.getByRole('dialog', { name: 'Saved ideas', exact: true }).locator('[data-idea-id="long"]')).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});


test('nearest preference refresh retains its scroll and last usable coordinates', async ({ page }) => {
  await page.goto('/?view=list');
  await page.evaluate(() => { navigator.geolocation.getCurrentPosition = resolve => resolve({ coords: { latitude: 32.799, longitude: -96.8 } }); });
  await page.getByRole('tab', { name: 'Nearby', exact: true }).click();
  await expect(page.getByRole('tab', { name: 'Nearby', exact: true })).toHaveAttribute('aria-selected', 'true');
  await tray(page).locator('.floating-modal__content').evaluate(el => { el.scrollTop = 250; });
  await expect.poll(() => page.evaluate(() => history.state.ideaView?.scroll)).toBe(250);
  const anchor = await page.evaluate(() => ({ id: history.state.ideaView.anchor, offset: history.state.ideaView.anchorOffset }));
  const anchorOffset = () => tray(page).locator('.floating-modal__content').evaluate((content, id) => {
    const item = content.querySelector(`[data-idea-id="${CSS.escape(id)}"]`);
    return item && item.getBoundingClientRect().top - content.getBoundingClientRect().top;
  }, anchor.id);
  await page.reload();
  await expect(page.getByRole('tab', { name: 'Nearby', exact: true })).toHaveAttribute('aria-selected', 'true');
  await expect(page.getByText('Distances use your last location.', { exact: false })).toBeVisible();
  await expect.poll(anchorOffset).toBeCloseTo(anchor.offset, 0);
  await page.evaluate(() => { navigator.geolocation.getCurrentPosition = resolve => resolve({ coords: { latitude: 32.799, longitude: -96.8 } }); });
  await page.getByRole('button', { name: 'Retry location', exact: true }).click();
  await expect(page.getByText('Distances use your last location.', { exact: false })).toHaveCount(0);
  await expect(page.getByRole('tab', { name: 'Nearby', exact: true })).toHaveAttribute('aria-selected', 'true');
  await expect(tray(page).locator(`[data-idea-id="${anchor.id}"]`)).toBeAttached();
});


test('bookmark menu fits a narrow screen with 44px targets', async ({ page }, info) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.goto('/?view=list');
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await expect(page.getByRole('link', { name: 'Saved ideas', exact: true })).toBeVisible();
  const drawer = page.getByRole('complementary', { name: 'Drawer' });
  await drawer.evaluate(async element => {
    await Promise.all(element.getAnimations({ subtree: true }).map(animation => animation.finished.catch(() => {})));
  });
  for (const button of await drawer.locator('a, button').all()) {
    const bounds = await button.boundingBox();
    expect(bounds.height).toBeGreaterThanOrEqual(43.99); // Allow subpixel rounding at the settled 44px size.
    expect(bounds.x).toBeGreaterThanOrEqual(0);
    expect(bounds.y).toBeGreaterThanOrEqual(0);
    expect(bounds.x + bounds.width).toBeLessThanOrEqual(320);
    expect(bounds.y + bounds.height).toBeLessThanOrEqual(568);
  }
  await page.screenshot({ path: info.outputPath('bookmark-menu-320.png') });
});

test('keyboard menu keeps focus inside the drawer and restores the opening control', async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.goto('/?view=map');
  const opener = page.getByRole('button', { name: 'Menu', exact: true });
  const close = page.getByRole('button', { name: 'Close menu' });
  const settings = page.getByRole('link', { name: 'Map settings' });
  await opener.press('Enter');
  await expect(close).toBeVisible();
  await expect(close).toBeFocused();
  await page.keyboard.press('Shift+Tab');
  await expect(settings).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(close).toBeFocused();
  await page.keyboard.press('Tab');
  await expect(page.getByRole('link', { name: 'Saved ideas' })).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(opener).toBeFocused();
  await expect(opener).toHaveAttribute('aria-expanded', 'false');
  await opener.press('Enter');
  await close.click();
  await expect(opener).toBeFocused();
  await expect(page).toHaveURL(/view=map/);
});
