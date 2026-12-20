import { test, expect } from './fixture.js';
test.use({ reducedMotion: 'no-preference' });
test('detail section pills use the dark-theme foreground', async ({ page }) => {
  await page.addInitScript(() => localStorage.setItem('improvement_map_theme', 'dark'));
  await page.goto('/suggestion/2');
  await expect(page.locator('.idea-tray')).not.toHaveAttribute('aria-busy', 'true');
  const pills = page.locator('.detail-pills .pill-text');
  await expect(pills).toHaveCount(4);
  for (const pill of await pills.all()) {
    await expect(pill).toHaveAttribute('data-theme', 'dark');
    await expect(pill).toHaveCSS('color', 'rgb(255, 255, 255)');
  }
});
test('map movement waits for outgoing text to finish', async ({ page }) => {
  await page.goto('/suggestion/2');
  const tray = page.locator('.idea-tray');
  await expect(tray).not.toHaveAttribute('aria-busy', 'true');
  await expect(page.locator('.detail-description')).not.toHaveClass(/detail-description-revealing/);
  await page.evaluate(() => {
    window.__navigationMotion = [];
    const setCenter = window.google.maps.Map.prototype.setCenter;
    window.google.maps.Map.prototype.setCenter = function (...args) {
      if (document.querySelector('.idea-tray')?.getAttribute('aria-busy') === 'true') {
        const mapText = [...document.querySelectorAll('.detail-typewriter-visible')].map(el => el.textContent).join('').trim();
        const description = document.querySelector('.detail-description p')?.innerText.trim() || '';
        window.__navigationMotion.push({ mapText, description });
      }
      return setCenter.apply(this, args);
    };
  });
  await page.getByRole('button', { name: 'Next idea', exact: true }).click();
  await expect(page).not.toHaveURL('/suggestion/2');
  await expect(tray).not.toHaveAttribute('aria-busy', 'true');
  const motion = await page.evaluate(() => window.__navigationMotion);
  expect(motion.length).toBeGreaterThan(0);
  expect(motion.every(frame => !frame.mapText && !frame.description)).toBe(true);
});
test('detail navigation keeps close and content available while loading', async ({ page }) => {
  await page.goto('/suggestion/2');
  const tray = page.getByRole('complementary', { name: 'Idea details', exact: true });
  await expect(tray).not.toHaveAttribute('aria-busy', 'true');
  const next = tray.getByRole('button', { name: 'Next idea', exact: true });
  const previous = tray.getByRole('button', { name: 'Previous idea', exact: true });
  await expect(tray.getByRole('button', { name: 'Photos', exact: true })).toHaveAttribute('aria-pressed', 'true');
  await page.evaluate(() => { window.__ux.hold = true; });
  await next.click();
  await expect(tray).toHaveAttribute('aria-busy', 'true');
  await expect(next).toBeDisabled();
  await expect(previous).toBeDisabled();
  await expect(tray.getByRole('button', { name: 'Close idea', exact: true })).toBeEnabled();
  await expect(tray.locator('.tray__body')).not.toHaveAttribute('inert');
  await expect(tray.getByRole('button', { name: 'Photos', exact: true })).toBeEnabled();
  await expect(page.locator('.map-list-fab')).toHaveAttribute('inert', '');
  await page.evaluate(() => { window.__ux.hold = false; });
  await expect(tray).not.toHaveAttribute('aria-busy', 'true');
  await expect(page).not.toHaveURL('/suggestion/2');
  await previous.click();
  await expect(page).toHaveURL('/suggestion/2');
  await expect(tray).not.toHaveAttribute('aria-busy', 'true');
});
test('detail toolbar exposes native titles and keyboard focus', async ({ page }) => {
  await page.goto('/suggestion/2');
  const tray = page.getByRole('complementary', { name: 'Idea details' });
  await expect(tray).not.toHaveAttribute('aria-busy', 'true');
  for (const name of ['Previous idea', 'Next idea', 'Save idea', 'Copy idea link', 'Close idea']) {
    const button = tray.getByRole('button', { name, exact: true });
    await expect(button).toHaveAttribute('title', name);
  }
  const next = tray.getByRole('button', { name: 'Next idea', exact: true });
  await next.focus();
  await expect(next).toBeFocused();
});

test('idea recovery retries a temporary error and reports a failed next idea', async ({ page }) => {
  await page.addInitScript(() => { window.__ux.detailFail = true; });
  await page.goto('/suggestion/2');
  const tray = page.locator('.idea-tray');
  await expect(tray.getByRole('heading', { name: 'Idea unavailable' })).toBeVisible();
  await page.evaluate(() => { window.__ux.detailFail = false; });
  await tray.getByRole('button', { name: 'Retry', exact: true }).click();
  await expect(tray.getByRole('button', { name: 'Photos', exact: true })).toBeEnabled();
  await expect(tray).not.toHaveAttribute('aria-busy', 'true');
  await expect(tray.getByRole('heading', { name: 'Idea unavailable' })).toHaveCount(0);
  await page.evaluate(() => { window.__ux.detailFail = true; });
  await tray.getByRole('button', { name: 'Next idea' }).click();
  await expect(tray.getByRole('alert')).toContainText('Showing the previous idea');
  await expect(page).toHaveURL('/suggestion/2');
  await expect(tray).not.toHaveAttribute('aria-busy', 'true');
  await page.evaluate(() => { window.__ux.detailFail = false; });
  await tray.getByRole('button', { name: 'Next idea' }).click();
  await expect(page).not.toHaveURL('/suggestion/2');
  await expect(tray).not.toHaveAttribute('aria-busy', 'true');
  await expect(tray.getByRole('alert')).toHaveCount(0);
});

test('idea recovery ignores an error arriving after the user closed details', async ({ page }) => {
  await page.goto('/?view=list');
  await page.locator('[data-idea-id="2"]').click();
  const tray = page.locator('.idea-tray');
  await expect(tray).not.toHaveAttribute('aria-busy', 'true');
  await page.evaluate(() => { window.__ux.detailFail = window.__ux.hold = true; });
  await tray.getByRole('button', { name: 'Next idea' }).click();
  await expect(tray).toHaveAttribute('aria-busy', 'true');
  await tray.getByRole('button', { name: 'Close idea' }).click();
  await expect(tray).toHaveCount(0);
  await page.evaluate(() => { window.__ux.hold = false; });
  await expect(page.getByRole('dialog', { name: 'Browse ideas' })).toBeVisible();
  await page.locator('[data-idea-id="2"]').getByText('Suggestion 2').scrollIntoViewIfNeeded();
  await expect(page).toHaveURL(/view=list/);
});

test('idea recovery makes clipboard success and failure visible', async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'clipboard', { value: {
      async writeText(url) {
        if (!window.__allowCopy) throw new Error('Clipboard blocked');
        window.__copied = url;
      },
    } });
  });
  await page.goto('/suggestion/1');
  const copy = page.getByRole('button', { name: 'Copy idea link' });
  await copy.click();
  await expect(page.getByRole('status').filter({ hasText: 'Could not copy' })).toBeInViewport();
  await page.evaluate(() => { window.__allowCopy = true; });
  await copy.click();
  await expect(page.getByRole('status').filter({ hasText: 'Link copied' })).toBeInViewport();
  expect(await page.evaluate(() => window.__copied)).toBe(page.url());
});
