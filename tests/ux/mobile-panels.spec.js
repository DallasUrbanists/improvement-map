import { test, expect } from './fixture.js';
import AxeBuilder from '@axe-core/playwright';

async function idea(page) {
  await page.goto('/suggestion/1');
  await expect(page.locator('.idea-tray')).not.toHaveAttribute('aria-busy', 'true');
}

test('Advanced marker settings can be reached and expanded from the keyboard', async ({ page }) => {
  await page.goto('/?view=map');
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('link', { name: 'Map settings' }).click();
  const dialog = page.getByRole('dialog', { name: 'Map settings' });
  const summary = dialog.locator('.settings-advanced summary');
  await dialog.locator('#map-marker-spotlight-size').focus();
  await page.keyboard.press('Tab');
  await expect(summary).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Tab');
  await expect(dialog.locator('#map-marker-pulse-speed')).toBeFocused();
  for (const input of await dialog.locator('input[type="range"]:visible').all()) {
    const label = await input.evaluate(el => el.labels[0].textContent.trim().toLowerCase());
    const name = await input.evaluate(el => (el.getAttribute('aria-label') || el.labels[0].textContent).toLowerCase());
    expect.soft(name).toContain(label);
  }
});

test('map settings controls expose their visible names and reset the active category', async ({ page }) => {
  await page.goto('/?view=map');
  const menu = page.getByRole('button', { name: 'Menu', exact: true });
  await menu.click();
  await page.getByRole('link', { name: 'Map settings' }).click();
  const dialog = page.getByRole('dialog', { name: 'Map settings' });
  await expect(dialog).toBeVisible();
  const reset = dialog.getByText('Reset to default', { exact: true }).locator('..');
  await expect.soft(reset).toHaveAccessibleName(/Reset to default/);
  const threshold = dialog.locator('#map-marker-threshold');
  await expect.soft(threshold).toHaveAccessibleName(/Show markers at zoom/);
  await dialog.getByRole('button', { name: 'Rail', exact: true }).click();
  const width = dialog.getByLabel('Line width');
  await width.press('End');
  await expect(width).toHaveValue('9');
  await reset.click();
  await expect(width).toHaveValue('2');
  await page.keyboard.press('Escape');
  await expect(menu).toBeFocused();
});

test('map settings preserve the idea tray and theme choices are reversible', async ({ page }) => {
  await idea(page);
  await page.getByRole('button', { name: 'Style settings', exact: true }).click();
  await page.getByRole('radio', { name: 'Dark', exact: true }).check();
  await expect(page.locator('html')).toHaveClass(/dark/);
  await page.getByRole('radio', { name: 'Light', exact: true }).check();
  await expect(page.locator('html')).toHaveClass(/light/);
  await page.getByRole('dialog', { name: 'Style settings' }).getByRole('button', { name: 'Close', exact: true }).click();
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('link', { name: 'Map settings' }).click();
  const settings = page.getByRole('dialog', { name: 'Map settings' });
  await expect(settings).toBeVisible();
  await expect(page.locator('.idea-tray')).toBeVisible();
  await expect(settings.locator('#map-marker-pulse-easing')).toBeHidden();
  await settings.getByRole('switch').click();
  await expect(settings.getByRole('switch')).toHaveAttribute('aria-checked', 'false');
  await settings.getByRole('button', { name: 'Rail', exact: true }).click();
  await expect(settings.getByLabel('Line width')).toBeVisible();
  await expect(page.locator('.floating-modal[aria-modal="true"]')).toHaveCount(1);
  await settings.getByRole('button', { name: 'Close', exact: true }).click();
  await expect(page).toHaveURL(/suggestion\/1$/);
  await expect(page.getByRole('button', { name: 'Menu', exact: true })).toBeFocused();
});

test('saved idea removal can be undone without changing saved order', async ({ page }) => {
  await page.goto('/?view=list');
  await page.locator('.idea-row').nth(0).getByRole('button').click();
  await page.locator('.idea-row').nth(1).getByRole('button').click();
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('link', { name: 'Saved ideas' }).click();
  await expect(page.locator('.idea-row')).toHaveCount(2);
  const before = await page.locator('[data-idea-id]').evaluateAll(els => els.map(el => el.dataset.ideaId));
  await page.locator('.idea-row').first().getByRole('button').click();
  await expect(page.locator('.idea-row')).toHaveCount(1);
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  expect(await page.locator('[data-idea-id]').evaluateAll(els => els.map(el => el.dataset.ideaId))).toEqual(before);
});

test('action removal undo restores the saved action', async ({ page }) => {
  await page.addInitScript(() => { window.__ux.actions = [{ id: 'a', summary: 'Attend the meeting', instructions: 'Bring your idea.' }]; });
  await idea(page);
  await page.getByRole('button', { name: 'Recommended Actions', exact: true }).click();
  await page.getByRole('button', { name: 'Save', exact: true }).click();
  await page.locator('.toast-notification__dismiss').click();
  await page.getByRole('button', { name: 'Menu', exact: true }).click();
  await page.getByRole('link', { name: 'Saved actions', exact: true }).click();
  await page.getByRole('button', { name: 'Remove', exact: true }).click();
  await page.getByRole('button', { name: 'Undo', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Attend the meeting' })).toBeVisible();
});

for (const size of [{ width: 320, height: 568 }, { width: 844, height: 390 }]) {
  test(`representatives and contact options fit ${size.width}x${size.height}`, async ({ page }, info) => {
    await page.setViewportSize(size);
    await page.addInitScript(() => {
      window.__ux.boundaries = Array.from({ length: 6 }, (_, i) => ({ id: i, entityName: 'City of Dallas', bodyName: 'City Council', districtName: `District ${i + 1}`, description: 'Local representation and neighborhood services.', whenToContact: 'For local street improvements.' }));
      window.__ux.representatives = Array.from({ length: 6 }, (_, i) => ({ id: i, name: `Representative ${i + 1}`, title: 'Council member', boundary: { entityName: 'City of Dallas', districtName: `District ${i + 1}` }, emails: ['office@example.test'], phones: ['2145550100'], webpage_url: 'https://example.test' }));
    });
    await idea(page);
    await page.locator('html').evaluate(el => { el.style.fontSize = '20px'; });
    await page.getByRole('button', { name: 'Representatives', exact: true }).click();
    const representatives = page.locator('.representatives-section');
    await expect(representatives.locator('.context-card')).toHaveCount(6);
    const contact = representatives.locator('.representative-contact-menu summary').first();
    await contact.click();
    const options = representatives.locator('.representative-contact-options').first();
    await expect(options.getByRole('link').first()).toBeInViewport({ ratio: .95 });
    await expect(options.getByRole('link', { name: /^Call/ })).toHaveCount(1);
    await expect(options.getByRole('link', { name: /^Email/ })).toHaveAttribute('href', 'mailto:office@example.test');
    expect(await representatives.evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    expect((await new AxeBuilder({ page }).include('.representatives-section').analyze()).violations).toEqual([]);
    await page.screenshot({ path: info.outputPath('representatives.png') });
  });
}


test('idea recovery keeps contact links reachable and Escape closes only contact details', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 568 });
  await page.addInitScript(() => {
    window.__ux.details = 'Widen the sidewalk.';
    window.__ux.representatives = [{ id: 1, name: 'Neighborhood representative', emails: ['office@example.test'], phones: ['2145550100'], webpage_url: 'https://example.test' }];
  });
  await idea(page);
  await page.getByRole('button', { name: 'Representatives', exact: true }).click();
  const menu = page.locator('.representative-contact-menu');
  const summary = menu.locator('summary');
  await summary.click();
  for (const link of await menu.getByRole('link').all()) {
    await link.scrollIntoViewIfNeeded();
    await expect(link).toBeInViewport({ ratio: .95 });
  }
  await menu.getByRole('link').last().press('Escape');
  await expect(menu).not.toHaveAttribute('open');
  await expect(summary).toBeFocused();
  await expect(page.locator('.idea-tray')).toBeVisible();
});

test('saved list restores reading position and searches a larger collection', async ({ page }) => {
  await page.goto('/bookmarks');
  await page.evaluate(async () => {
    const { saveBookmark } = await import('/src/services/bookmarks.js');
    for (let i = 1; i <= 15; i++) saveBookmark({ id: String(i), content: { summary: `Suggestion ${i}` }, location: { address: 'Elm Street, Dallas, TX' } });
  });
  const saved = page.getByRole('dialog', { name: 'Saved ideas', exact: true });
  await expect(saved.locator('.idea-row')).toHaveCount(15);
  const item = saved.locator('[data-idea-id="3"]');
  await item.scrollIntoViewIfNeeded();
  await item.click();
  await expect(page.locator('.idea-tray')).not.toHaveAttribute('aria-busy', 'true');
  await page.getByRole('button', { name: 'Close idea', exact: true }).click();
  await expect(saved).toBeVisible();
  await expect.poll(() => saved.locator('.floating-modal__content').evaluate(el => el.scrollTop)).toBeGreaterThan(0);
  await saved.getByRole('searchbox', { name: 'Search saved ideas' }).fill('Suggestion 12');
  await expect(saved.locator('.idea-row')).toHaveCount(1);
  await expect(saved.locator('[data-idea-id="12"]')).toBeVisible();
  await expect(page).toHaveTitle('Saved ideas | Improvement Map');
  await saved.locator('[data-idea-id="12"]').click();
  await page.getByRole('button', { name: 'Close idea', exact: true }).click();
  await expect(saved.getByRole('searchbox', { name: 'Search saved ideas' })).toHaveValue('Suggestion 12');
  await expect(saved.locator('.idea-row')).toHaveCount(1);
  await expect(saved.locator('[data-idea-id="12"]')).toBeFocused();
});
