import { test, expect } from './fixture.js';
import { audit } from './audit.js';

test('empty, denied location, unavailable detail and enlarged text', async ({ page }, info) => {
  const check = audit(page, info);
  await page.addInitScript(() => { window.__ux.empty = true; });
  await page.goto('/?view=list');
  await expect(page.getByRole('heading', { name: 'No ideas yet' })).toBeVisible();
  await check('browse-empty');
  await page.getByRole('tab', { name: 'Nearby' }).click();
  const panel = page.getByRole('tabpanel');
  const tabs = page.getByRole('tab');
  for (const tab of await tabs.all()) await expect(tab).toHaveAttribute('aria-controls', await panel.getAttribute('id'));
  await expect(panel).toHaveAttribute('aria-labelledby', await page.getByRole('tab', { selected: true }).getAttribute('id'));
  await check('location-denied');
  await page.addStyleTag({ content: 'html { font-size: 200% !important; }' });
  await check('enlarged-text');
  await page.goto('/suggestion/missing');
  await expect(page.getByRole('heading', { name: 'Idea unavailable' })).toBeVisible();
  await check('detail-error');
});
