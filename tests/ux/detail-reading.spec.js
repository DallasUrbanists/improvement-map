import { test, expect } from './fixture.js';

for (const size of [{ width: 375, height: 667 }, { width: 320, height: 568 }]) {
  test(`reading sheet ${size.width}`, async ({ page }, info) => {
    await page.setViewportSize(size);
    await page.goto('/suggestion/1');
    const tray = page.locator('.idea-tray');
    await expect(tray).not.toHaveAttribute('aria-busy', 'true');
    await page.evaluate(() => {
      // Match the fixture overlay's linear projection when framing the marker.
      window.google.maps.Map.prototype.panBy = function (x, y) {
        this.setCenter({ lat: this.getCenter().lat() - y / 10000, lng: this.getCenter().lng() + x / 10000 });
      };
    });
    const summary = page.locator('.detail-marker-summary');
    // Use the reported long headline to exercise the actual layout observer.
    await summary.locator('[aria-hidden="true"]').evaluate(el => { el.textContent = 'Improve pedestrian safety and crossing convenience by adjusting signal timing or narrowing this wide intersection.'; });
    await page.setViewportSize({ ...size, height: size.height - 1 });
    await expect.poll(() => summary.evaluate(el => parseFloat(getComputedStyle(el).fontSize))).toBeGreaterThanOrEqual(16);
    await expect.poll(async () => {
      const a = await summary.boundingBox(); const b = await tray.boundingBox(); return b.y - a.y - a.height;
    }).toBeGreaterThanOrEqual(10);
    const marker = await page.locator('.detail-map-target').boundingBox();
    await expect(page.locator('.detail-marker-byline')).toHaveCount(0);
    await expect(page.locator('.detail-description-byline')).toHaveText('October 1 · Test Contributor');
    expect(marker.y).toBeGreaterThan((await page.locator('.address-bar').boundingBox()).y);
    await page.screenshot({ path: info.outputPath('compact.png') });
    await page.getByRole('button', { name: 'Expand details', exact: true }).click();
    await expect(page.locator('.tray-layer').filter({ has: tray })).toHaveAttribute('data-position', 'max');
    expect((await tray.boundingBox()).y).toBe(80);
    await expect(page.locator('.detail-reading-heading')).toBeVisible();
    await expect(summary).toBeHidden();
    await page.screenshot({ path: info.outputPath('reading.png') });
    await page.getByRole('button', { name: 'Show map', exact: true }).click();
    await expect(page.locator('.tray-layer').filter({ has: tray })).toHaveAttribute('data-position', 'medium');
    await page.getByRole('button', { name: 'Expand details', exact: true }).click();
    await page.getByRole('button', { name: 'Next idea', exact: true }).click();
    await expect(page.locator('.tray-layer').filter({ has: tray })).toHaveAttribute('data-position', 'medium');
  });
}

test('wheel gestures move between medium and max only at the scroll boundary', async ({ page }) => {
  await page.goto('/suggestion/1');
  const tray = page.locator('.idea-tray');
  const trayLayer = page.locator('.tray-layer').filter({ has: tray });
  await expect(tray).not.toHaveAttribute('aria-busy', 'true');
  await expect(trayLayer).toHaveAttribute('data-position', 'medium');

  const wheel = deltaY => tray.evaluate((el, deltaY) => {
    const event = new WheelEvent('wheel', { bubbles: true, cancelable: true, deltaX: 0, deltaY });
    el.dispatchEvent(event);
    return event.defaultPrevented;
  }, deltaY);
  const body = tray.locator('.tray__body');
  await tray.locator('.tray__body-content').evaluate(el => { el.insertAdjacentHTML('beforeend', '<div style="height:1600px;flex:0 0 auto"></div>'); });
  await expect.poll(() => body.evaluate(el => el.scrollHeight > el.clientHeight)).toBe(true);
  expect(await wheel(120)).toBe(true);
  await expect(trayLayer).toHaveAttribute('data-position', 'max');

  await body.evaluate(el => { el.scrollTop = 40; });
  await expect.poll(() => body.evaluate(el => el.scrollTop)).toBeGreaterThan(0);
  expect(await wheel(-120)).toBe(false);
  await expect(trayLayer).toHaveAttribute('data-position', 'max');

  await body.evaluate(el => { el.scrollTop = 0; });
  await expect.poll(() => body.evaluate(el => el.scrollTop)).toBe(0);
  expect(await wheel(-120)).toBe(true);
  await expect(trayLayer).toHaveAttribute('data-position', 'medium');
});

test('a short detail handle announces that activation closes it', async ({ page }) => {
  await page.setViewportSize({ width: 1024, height: 1080 });
  await page.addInitScript(() => { window.__ux.details = 'Plant trees here.'; });
  await page.goto('/suggestion/1');
  const tray = page.getByRole('complementary', { name: 'Idea details' });
  const handle = page.getByRole('button', { name: 'Close details', exact: true });
  await expect(handle).toHaveAttribute('aria-expanded', 'true');
  await handle.press('Enter');
  await expect(tray).toHaveCount(0);
});

test('detail tray handle supports pointer movement and snaps between positions', async ({ page }) => {
  await page.goto('/suggestion/1');
  const tray = page.getByRole('complementary', { name: 'Idea details' });
  await expect(tray).not.toHaveAttribute('aria-busy', 'true');
  const layer = page.locator('.tray-layer').filter({ has: tray });
  const handle = page.getByRole('button', { name: 'Expand details' });
  expect((await handle.boundingBox()).height).toBe(12);
  await handle.evaluate(el => {
    const fire = (type, clientY, timeStamp, buttons = 0) => {
      const event = new PointerEvent(type, { bubbles: true, pointerId: 1, button: 0, buttons, clientY });
      Object.defineProperty(event, 'timeStamp', { value: timeStamp });
      el.dispatchEvent(event);
    };
    fire('pointerdown', 400, 10);
    fire('pointermove', 350, 20, 1);
    fire('pointerup', 350, 30);
  });
  await expect(layer).toHaveAttribute('data-position', 'max');
  await expect(page.getByRole('button', { name: 'Show map' })).toHaveAttribute('aria-expanded', 'true');
  await page.getByRole('button', { name: 'Show map' }).click();
  await expect(layer).toHaveAttribute('data-position', 'medium');
});

test('map target and spotlight switch with the reading tray', async ({ page }) => {
  await page.goto('/suggestion/1');
  const tray = page.getByRole('complementary', { name: 'Idea details' });
  await expect(tray).not.toHaveAttribute('aria-busy', 'true');
  const target = page.locator('.detail-map-target');
  const backdrop = page.locator('.workspace-backdrop-detail');
  await expect(target).toHaveCSS('opacity', '1');
  await page.getByRole('button', { name: 'Expand details' }).click();
  await expect(target).toHaveCSS('opacity', '0');
  await expect(backdrop).toHaveCSS('--spotlight-opacity', '0');
  await page.getByRole('button', { name: 'Show map' }).click();
  await expect(target).toHaveCSS('opacity', '1');
  await expect(backdrop).toHaveCSS('--spotlight-opacity', '1');
});
