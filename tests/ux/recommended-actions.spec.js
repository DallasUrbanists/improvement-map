import { test, expect } from './fixture.js';

const action = { id: '1', summary: 'Contact your representative', instructions: 'Share your idea.', reason: 'Improve the street.' };
async function open(page) {
  await page.goto('/suggestion/1');
  await expect(page.locator('.idea-tray')).not.toHaveAttribute('aria-busy', 'true');
  await page.getByRole('button', { name: 'Recommended Actions', exact: true }).click();
  await expect(page.locator('.recommended-actions-content')).toBeVisible();
}
async function openSavedActions(page) {
  const dismiss = page.locator('.toast-notification__dismiss');
  if (await dismiss.isVisible()) await dismiss.click();
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('link', { name: 'Saved actions', exact: true }).click();
}
const savedCount = page => page.evaluate(() => Object.keys(JSON.parse(localStorage.getItem('improvement_map_actions_v1')).saved).length);

test('311 search uses the configured API origin without navigating', async ({ page }) => {
  await open(page);
  await expect(page.getByRole('link', { name: 'or try our 311 search engine' })).toHaveAttribute('href', 'https://api.presentation.test/playground/recommendables?idea=1');
});
test('idea recovery shows previously generated recommendations during outages and refreshes on retry', async ({ page }) => {
  await page.addInitScript(a => { window.__ux.generated = [a]; }, action);
  await open(page);
  await page.getByRole('button', { name: 'Generate recommended actions' }).click();
  await expect(page.getByRole('button', { name: action.summary })).toBeVisible();
  await page.getByRole('button', { name: 'Photos', exact: true }).click();
  await page.evaluate(() => { window.__ux.actionsFail = true; });
  await page.getByRole('button', { name: 'Recommended Actions', exact: true }).click();
  await expect(page.getByRole('alert')).toContainText('previously generated');
  await expect(page.getByRole('button', { name: action.summary })).toBeVisible();
  await page.evaluate(() => {
    window.__ux.actionsFail = false;
    window.__ux.actions = [{ id: '2', summary: 'Attend a meeting' }];
  });
  await page.getByRole('button', { name: 'Retry loading' }).click();
  await expect(page.getByRole('button', { name: 'Attend a meeting' })).toBeVisible();
  await expect(page.getByRole('button', { name: action.summary })).toHaveCount(0);
  expect(await page.evaluate(() => window.__ux.matches)).toBe(1);
});
test('idea recovery keeps stored actions readable when optional fields have unexpected types', async ({ page }) => {
  await page.addInitScript(a => {
    window.__ux.actions = [{ ...a, reason: { message: 'Unexpected' }, instructions: ['Unexpected'], sourceUrl: 42 }];
  }, action);
  await open(page);
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.goto('/my-actions');
  await expect(page.getByRole('heading', { name: action.summary })).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
});
test('hiding clears saved status, hidden rows can be reviewed, and actions can be saved again', async ({ page }) => {
  await page.addInitScript(a => { window.__ux.actions = [a]; }, action);
  await open(page);
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.getByRole('button', { name: 'Hide', exact: true }).click();
  await expect(page.getByText('All recommendations are hidden.', { exact: false })).toBeVisible();
  await expect.poll(() => savedCount(page)).toBe(0);
  await page.reload();
  await page.getByRole('button', { name: 'Recommended Actions', exact: true }).click();
  await page.getByRole('button', { name: 'Show hidden (1)', exact: true }).click();
  await expect(page.locator('.action-row')).toHaveCSS('opacity', '0.5');
  await expect(page.getByRole('button', { name: 'Save', exact: true })).toHaveCount(0);
  await page.getByRole('button', { name: 'Unhide', exact: true }).click();
  await expect.poll(() => savedCount(page)).toBe(0);
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect.poll(() => savedCount(page)).toBe(1);
  await openSavedActions(page);
  await expect(page.getByRole('heading', { name: action.summary })).toBeVisible();
  await page.getByRole('button', { name: 'Remove', exact: true }).click();
  await expect(page.getByText('No saved actions yet.', { exact: false })).toBeVisible();
  await page.getByRole('dialog', { name: 'Saved actions', exact: true }).getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page).toHaveURL(/suggestion\/1$/);
});
test('generation is explicit, cached, and identity survives attached results', async ({ page }) => {
  await page.addInitScript(a => { window.__ux.generated = [{ ...a, why: 'Catalog reason' }]; }, action);
  await open(page);
  await expect(page.getByRole('button', { name: 'Generate recommended actions' })).toBeVisible();
  expect(await page.evaluate(() => window.__ux.matches || 0)).toBe(0);
  await page.getByRole('button', { name: 'Generate recommended actions' }).click();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.reload();
  await page.getByRole('button', { name: 'Recommended Actions', exact: true }).click();
  await expect(page.getByRole('button', { name: action.summary })).toBeVisible();
  expect(await page.evaluate(() => window.__ux.matches || 0)).toBe(0);
  await page.addInitScript(a => { window.__ux.actions = [{ ...a, id: 'attached', recommendableId: '1' }]; }, action);
  await page.reload();
  await expect(page.locator('.idea-tray')).not.toHaveAttribute('aria-busy', 'true');
  await page.getByRole('button', { name: 'Recommended Actions', exact: true }).click();
  await expect(page.getByRole('button', { name: 'Unsave', exact: true })).toBeVisible();
});
test('errors stay distinct from empty results and failed storage never claims success', async ({ page }) => {
  await page.addInitScript(() => { window.__ux.actionsFail = true; });
  await open(page);
  await expect(page.getByRole('button', { name: 'Generate recommended actions' })).toHaveCount(0);
  await expect(page.getByRole('button', { name: 'Retry loading' })).toBeVisible();
  await page.evaluate(() => { window.__ux.actionsFail = false; window.__ux.matchFail = true; });
  await page.getByRole('button', { name: 'Retry loading' }).click();
  await page.getByRole('button', { name: 'Generate recommended actions' }).click();
  await expect(page.getByText('Matching failed')).toBeVisible();
  await page.evaluate(a => { window.__ux.matchFail = false; window.__ux.generated = [a]; }, action);
  await page.getByRole('button', { name: 'Generate recommended actions' }).click();
  await expect(page.getByRole('button', { name: action.summary })).toBeVisible();
  await page.evaluate(() => { Storage.prototype.setItem = () => { throw Error('Quota'); }; });
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await expect(page.getByText('Unable to save on this device.', { exact: false })).toBeVisible();
  await expect(page.getByRole('button', { name: 'Save', exact: true })).toBeVisible();
});
for (const size of [{ width: 360, height: 880 }, { width: 320, height: 568 }, { width: 880, height: 360 }]) {
  test(`100 recommendations fit ${size.width}x${size.height}`, async ({ page }, info) => {
    await page.setViewportSize(size);
    await page.addInitScript(a => { window.__ux.actions = Array.from({ length: 100 }, (_, i) => ({ ...a, id: String(i), summary: `${i} ${'LongTitle'.repeat(12)}`, instructions: 'Long instructions. '.repeat(100) })); }, action);
    await open(page);
    await expect(page.locator('.recommended-actions-content .action-row')).toHaveCount(10);
    await page.getByRole('button', { name: 'Show 10 more' }).click();
    await expect(page.locator('.recommended-actions-content .action-row')).toHaveCount(20);
    await page.locator('.recommended-actions-content .action-row-open').first().click();
    expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
    const buttons = await page.getByRole('dialog', { name: 'Action details' }).locator('button').evaluateAll(els => els.map(el => el.getBoundingClientRect().height));
    expect(buttons.every(height => height >= 44)).toBe(true);
    await page.screenshot({ path: info.outputPath('recommendations.png') });
  });
}
