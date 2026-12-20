import { test, expect } from './fixture.js';
test.use({ reducedMotion: 'no-preference' });
for (const size of [{width:360,height:880},{width:412,height:915},{width:880,height:360}]) {
  test(`content fitting tray ${size.width}x${size.height}`, async ({ page }, info) => {
    await page.setViewportSize(size);
    await page.addInitScript(() => { window.__ux.details = 'Short description.'; window.__ux.actions = [{ id: 'action', summary: 'Test action', instructions: 'Details arriving later. '.repeat(80) }]; });
    await page.goto('/suggestion/1');
    const tray = page.getByRole('complementary', { name: 'Idea details' });
    await expect(tray).not.toHaveAttribute('aria-busy', 'true');
    await expect(page.locator('.detail-description-inner > p').first()).toHaveText('Short description.');
    const content = tray.locator('.tray__body');
    const photos = tray.getByRole('button', { name: 'Photos', exact: true });
    await expect(photos).toHaveAttribute('aria-pressed', 'true');
    await expect(page.locator('.detail-photo-thumbnail')).toHaveCount(2);
    const actions = tray.getByRole('button', { name: 'Recommended Actions', exact: true });
    await actions.click();
    await expect(actions).toHaveAttribute('aria-pressed', 'true');
    await expect(photos).toHaveAttribute('aria-pressed', 'false');
    await expect(page.getByRole('button', { name: 'Test action' })).toBeVisible();
    await expect(page.locator('.detail-photo-thumbnail')).toHaveCount(0);
    const metrics = await content.evaluate(el => ({ height: el.clientHeight, scroll: el.scrollHeight }));
    expect(metrics.height).toBeGreaterThan(0);
    expect(metrics.scroll).toBeGreaterThanOrEqual(metrics.height);
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    await page.screenshot({ path: info.outputPath('content-fitting-tray.png') });
  });
}
