import { readFileSync, existsSync } from 'node:fs';
import { test, expect } from '@playwright/test';
const index = JSON.parse(readFileSync('storybook-static/index.json', 'utf8'));
const selection = process.env.STORYBOOK_SELECTED === '1' ? JSON.parse(readFileSync('test-results/storybook/selection.json', 'utf8')).files : null;
const stories = Object.values(index.entries).filter(entry => entry.type === 'story' && (!selection || selection.includes(entry.importPath.replace(/^\.\//, ''))));
const blockedRequests = new WeakMap();

test.beforeEach(async ({ context, page, baseURL }) => {
  const origin = new URL(baseURL).origin;
  const blocked = [];
  blockedRequests.set(page, blocked);
  await context.route('**/*', route => {
    const url = new URL(route.request().url());
    if (url.origin === origin && ['GET', 'HEAD'].includes(route.request().method())) return route.continue();
    blocked.push(`${route.request().method()} ${url.origin}${url.pathname}`);
    return route.abort('blockedbyclient');
  });
  await page.addInitScript(() => {
    // Detect any attempt to use real app storage or permissions, including reads.
    for (const method of ['getItem', 'setItem', 'removeItem']) {
      const original = Storage.prototype[method];
      Storage.prototype[method] = function (key, ...args) {
        if (String(key).startsWith('improvement_map_')) throw Error('Story attempted application storage access');
        return original.call(this, key, ...args);
      };
    }
    Storage.prototype.clear = () => { throw Error('Story attempted to clear browser storage'); };
    Object.defineProperty(navigator, 'geolocation', { configurable: true, value: { getCurrentPosition() { throw Error('Story requested location'); }, watchPosition() { throw Error('Story requested location'); } } });
  });
});
test.afterEach(async ({ page }) => { expect(blockedRequests.get(page), 'Catalog attempted external traffic or a write request').toEqual([]); });

async function openStory(page, id, theme) {
  await page.goto(`iframe.html?id=${id}&viewMode=story&globals=theme:${theme}`);
  await expect(page.locator('html')).toHaveAttribute('data-storybook-preview', 'ready', { timeout: 15000 });
  await expect(page.locator('html')).toHaveAttribute('data-storybook-ready', id, { timeout: 15000 });
  await expect(page.locator('.sb-errordisplay')).not.toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  // Production transitions must settle before screenshots (including Teleports).
  await expect(page.locator('.map-tray-enter-active')).toHaveCount(0);
}

for (const story of stories) {
  test(`render ${story.id}`, async ({ page }, info) => {
    test.skip(!story.tags?.includes('visual') && !['desktop-light', 'webkit-panels'].includes(info.project.name), 'Non-visual stories receive one isolated render smoke check.');
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await openStory(page, story.id, info.project.use.colorScheme);
    await expect(page.locator('html')).toHaveClass(new RegExp(info.project.use.colorScheme));
    expect(errors).toEqual([]);
    if (story.title.startsWith('Components/')) {
      // Raw stories expose one component boundary for review; appearance is reviewed in screenshots.
      const root = page.locator('#storybook-root');
      if (story.title === 'Components/Actions/PillText' && /--(?:sizes|clickable-interaction|exclusive-selection-interaction)$/.test(story.id)) {
        await expect(root.locator(':scope > *')).toHaveCount(3);
        if (story.id.endsWith('--sizes')) {
          for (const size of ['small', 'regular', 'large']) await expect(root.locator(`:scope > [data-size="${size}"]`)).toHaveCount(1);
        }
      } else if (story.title === 'Components/Feedback/ToastNotification' && !story.id.endsWith('--auto-dismiss')) {
        await expect(page.locator('.toast-notification-stack')).toHaveCount(1);
      } else if (story.title === 'Components/Containers/MapTray' && story.id.endsWith('--closed')) {
        await expect(root.locator(':scope > *')).toHaveCount(0);
      } else if (story.title === 'Components/Navigation/MapToolbar') {
        // Its direct harness includes the real AddressBar menu opener.
        await expect(root.locator(':scope > *')).toHaveCount(2);
      } else if (story.title === 'Components/Maps/StyleSettings') {
        // Two independent launcher buttons and a teleported modal.
        await expect(root.locator(':scope > *')).toHaveCount(2);
      } else if (story.title === 'Components/Overlays/AnnouncementDialog') {
        // The component's modal is teleported, including the dismissed state.
        await expect(root.locator(':scope > *')).toHaveCount(0);
        if (story.id.endsWith('--welcome')) await expect(page.getByRole('dialog', { name: 'Welcome guide' })).toBeVisible();
      } else if (story.title === 'Components/Feedback/BookmarkFeedback') {
        // A feedback component can produce zero, one or two independent messages.
        const count = story.id.endsWith('--playground') ? 0 : story.id.endsWith('--visible-notice') ? 2 : 1;
        await expect(root.locator(':scope > *')).toHaveCount(count);
      } else await expect(root.locator(':scope > *')).toHaveCount(1);
      if (story.title === 'Components/Rows/IdeaSummaryRow') {
        await expect(root.getByRole('list')).toHaveCount(1);
      }
    }
    if (!story.tags?.includes('visual')) return;
    const imageOptions = { animations: 'disabled', caret: 'hide' };
    if (existsSync(info.snapshotPath(`${story.id}.png`))) {
      await expect(page).toHaveScreenshot(`${story.id}.png`, imageOptions);
    } else {
      await info.attach(`${story.id}-candidate.png`, { body: await page.screenshot(imageOptions), contentType: 'image/png' });
      info.annotations.push({ type: 'visual-review-pending', description: 'Render passed; screenshot comparison is not covered until a baseline is reviewed and committed on this OS/profile.' });
    }
  });
}

test('catalog documents and manifests load under the public subpath', async ({ page, request }) => {
  expect(Object.values(index.entries).every(entry => entry.title.startsWith('Foundations/') || entry.title.startsWith('Components/') || entry.title.startsWith('Screens/')), 'Catalog entries belong to foundations, component, or screen groups').toBe(true);
  await page.goto('?path=/docs/components-actions-actionbutton--docs');
  const menu = page.getByRole('button', { name: 'Open navigation menu' });
  if (await menu.isVisible()) await menu.click();
  await expect(page.getByRole('link', { name: /Improvement Map/ })).toHaveAttribute('href', '../');
  for (const file of ['index.json', 'manifests/components.json', 'manifests/docs.json']) {
    const response = await request.get(file); expect(response.ok(), file).toBeTruthy();
  }
});
