import { existsSync } from 'node:fs';
import { test, expect } from '@playwright/test';

const prefix = 'components-actions-actionbutton';

async function openAction(page, story, theme, args = '') {
  const query = new URLSearchParams({ id: `${prefix}--${story}`, viewMode: 'story', globals: `theme:${theme}` });
  if (args) query.set('args', args);
  await page.goto(`iframe.html?${query}`);
  await expect(page.locator('html')).toHaveAttribute('data-storybook-ready', `${prefix}--${story}`);
  await page.evaluate(() => document.fonts.ready);
  await page.mouse.move(200, 200);
  return page.locator('#storybook-root > button.action-button');
}

async function candidate(page, info, name) {
  const options = { animations: 'disabled', caret: 'hide' };
  if (existsSync(info.snapshotPath(`${name}.png`))) {
    await expect(page).toHaveScreenshot(`${name}.png`, options);
  } else {
    await info.attach(`${name}-candidate.png`, { body: await page.screenshot(options), contentType: 'image/png' });
    info.annotations.push({ type: 'visual-review-pending', description: 'ActionButton state candidate; no approved baseline.' });
  }
}

for (const variant of ['neutral', 'primary', 'secondary']) {
  test(`ActionButton square icon ${variant}: visual and pointer states`, async ({ page }, info) => {
    const theme = info.project.use.colorScheme || 'light';
    const button = await openAction(page, 'square-icon', theme, `variant:${variant};icon:layer-group;label:Map layers`);
    await expect(button).toHaveCount(1);
    await expect(button).toHaveClass(/action-button--square-icon/);
    await expect(button).toHaveAttribute('title', 'Map layers');
    await expect(button).toHaveText('');
    await expect(button.locator('i')).toHaveClass(/fa-layer-group/);
    await candidate(page, info, `components-actions-action-button--square-icon-${variant}-default`);
    await button.hover();
    await candidate(page, info, `components-actions-action-button--square-icon-${variant}-hover`);
    await page.mouse.down();
    await candidate(page, info, `components-actions-action-button--square-icon-${variant}-press`);
    await page.mouse.up();
    await page.mouse.move(200, 200);
    await button.focus();
    await expect(button).toBeFocused();
    await candidate(page, info, `components-actions-action-button--square-icon-${variant}-focus`);
  });
}

for (const layout of ['floating', 'tight']) {
  test(`ActionButton text ${layout}: icon optional, label stays visible`, async ({ page }, info) => {
    const theme = info.project.use.colorScheme || 'light';
    const button = await openAction(page, 'text', theme, `layout:${layout};icon:none;label:Browse`);
    await expect(button).toHaveClass(/action-button--text/);
    await expect(button).toHaveText('Browse');
    await expect(button).toHaveAttribute('title', 'Browse');
    await expect(button.locator('i')).toHaveCount(0);
  });
}

test('ActionButton circle-label and menu-row retain their distinct sizing and label treatment', async ({ page }, info) => {
  const theme = info.project.use.colorScheme || 'light';
  const circle = await openAction(page, 'circle-label', theme, 'variant:primary;icon:plus;label:New');
  await expect(circle).toHaveClass(/action-button--circle-label/);
  await expect(circle).toHaveText('New');
  await expect(circle).toHaveAttribute('title', 'New');
  const circleBox = await circle.boundingBox();
  expect(circleBox.width).toBe(72);
  expect(circleBox.height).toBe(72);

  const row = await openAction(page, 'menu-row', theme, 'icon:bars;label:Browse');
  await expect(row).toHaveClass(/action-button--menu-row/);
  await expect(row).toHaveAttribute('data-layout', 'tight');
  const rowBox = await row.boundingBox();
  const rootBox = await page.locator('#storybook-root').boundingBox();
  expect(rowBox.width).toBeCloseTo(rootBox.width, 0);
});

test('ActionButton disabled presentation forwards native disabled and configured name', async ({ page }, info) => {
  const theme = info.project.use.colorScheme || 'light';
  const disabled = await openAction(page, 'disabled', theme, 'presentation:square-icon;icon:xmark;label:Unavailable;disabled:true');
  await expect(disabled).toBeDisabled();
  await expect(disabled).toHaveAttribute('aria-label', 'Unavailable');
});
