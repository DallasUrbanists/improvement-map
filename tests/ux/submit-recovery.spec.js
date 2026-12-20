import { test, expect, draft, draftKey, photo } from './fixture.js';
import AxeBuilder from '@axe-core/playwright';

async function openDraft(page, overrides = {}) {
  await page.addInitScript(({ key, value }) => {
    if (!sessionStorage.getItem('seeded')) {
      localStorage.setItem(key, JSON.stringify(value));
      sessionStorage.setItem('seeded', '1');
    }
  }, { key: draftKey, value: { ...draft, step: 4, ...overrides } });
  await page.goto('/submit');
}

const submit = page => page.getByRole('button', { name: 'Submit', exact: true });
const photoFile = { name: 'crossing.svg', mimeType: 'image/svg+xml', buffer: Buffer.from(photo.split(',')[1], 'base64') };

test('pin actions stay reachable through rotation and enlarged text', async ({ page }) => {
  await openDraft(page, { step: 1 });
  const confirm = page.getByTestId('pin-and-continue');
  const cancel = page.getByRole('button', { name: 'Cancel pin' });
  await expect(confirm).toBeEnabled();
  for (const [width, height, scale] of [[568, 320, 100], [640, 360, 100], [320, 568, 100], [320, 568, 200], [568, 320, 200]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(size => { document.documentElement.style.fontSize = size + '%'; }, scale);
    await expect.poll(() => page.evaluate(() => {
      const bounds = selector => document.querySelector(selector).getBoundingClientRect();
      const list = bounds('.map-list-fab');
      const crosshair = bounds('.submission-crosshair');
      const pin = bounds('[data-testid="pin-and-continue"]');
      const cancel = bounds('.cancel-pin-button');
      return pin.top >= crosshair.bottom && pin.bottom <= cancel.top && cancel.bottom <= innerHeight
        && [pin, cancel].every(r => r.left >= 0 && r.right <= innerWidth && (r.bottom <= list.top || r.left >= list.right));
    }), `${width}×${height} at ${scale}%`).toBe(true);
  }
  await cancel.click();
  await page.getByRole('button', { name: 'New', exact: true }).click();
  await confirm.click();
  await expect(page.getByRole('dialog', { name: 'Attach photos' })).toBeVisible();
});

test('covered map controls leave the tab order during description and review', async ({ page }) => {
  await openDraft(page, { step: 3, details: draft.details.repeat(24) });
  const settings = page.locator('.style-settings-launch');
  for (const step of [3, 4]) {
    for (const [width, height] of [[320, 568], [750, 342]]) {
      await page.setViewportSize({ width, height });
      if (step === 4) {
        await page.reload();
        await expect(page.getByRole('region', { name: 'Review submission' })).toBeVisible();
        await expect(settings).toHaveCount(1);
      }
      await expect(settings).toBeHidden();
      const scan = await new AxeBuilder({ page }).withRules(['target-size']).analyze();
      expect(scan.violations).toEqual([]);
    }
    await page.setViewportSize({ width: 1280, height: 800 });
    await expect(settings).toBeVisible();
    if (step === 3) await page.getByTestId('step-three-navigation').getByRole('button', { name: 'Next' }).click();
  }
});

test('a short screen keeps review fields reachable and identifies the first invalid field', async ({ page }, info) => {
  await page.setViewportSize({ width: 568, height: 320 });
  await openDraft(page, { author: { name: '', email: 'bad' }, details: draft.details.repeat(12) });
  const name = page.locator('#input-author-name');
  const email = page.locator('#input-author-email');
  await submit(page).click();
  await expect(name).toBeFocused();
  await expect(name).toHaveAttribute('aria-invalid', 'true');
  await expect(name).toHaveAccessibleDescription(/name is required/i);
  await expect(email).toHaveAccessibleDescription(/valid email/i);
  await expect(name).toBeInViewport();
  if (process.env.UX_SCAN !== '0') await info.attach('short-screen-validation.png', {
    body: await page.screenshot({ animations: 'disabled', scale: 'css' }), contentType: 'image/png',
  });
  await name.fill(draft.author.name);
  await submit(page).click();
  await expect(email).toBeFocused();
  await expect(email).toBeInViewport();
  await page.setViewportSize({ width: 568, height: 240 });
  await email.fill(draft.author.email);
  await expect(email).toBeInViewport();
  await expect(email).not.toHaveAttribute('aria-invalid', 'true');
  await expect(submit(page)).toBeInViewport();
  await page.setViewportSize({ width: 568, height: 320 });
  await page.evaluate(() => { window.__ux.unconfirmed = true; document.documentElement.style.fontSize = '200%'; });
  await submit(page).click();
  const outcome = page.getByRole('dialog', { name: 'Submission unconfirmed' });
  const heading = outcome.getByRole('heading');
  await expect(heading).toBeInViewport({ ratio: 1 });
  await expect(outcome.getByRole('status')).toBeInViewport({ ratio: 1 });
  if (await heading.evaluate(el => el === document.activeElement)) await page.keyboard.press('Tab');
  for (const name of ['Edit details', 'Retry submission', 'Go to browse']) {
    const action = outcome.getByRole('button', { name });
    await expect(action).toBeFocused();
    await expect(action).toBeInViewport();
    if (name !== 'Go to browse') await page.keyboard.press('Tab');
  }
  expect(await page.evaluate(() => window.__ux.submits)).toBe(1);
});

test('a repeated activation creates one idea and the status dialog holds keyboard focus', async ({ page }) => {
  await openDraft(page);
  await page.evaluate(() => { window.__ux.hold = true; });
  await submit(page).evaluate(button => { button.click(); button.click(); });
  await expect(page.getByRole('progressbar', { name: 'Submission progress' })).toHaveAttribute('value', '85');
  await page.evaluate(() => { window.__ux.hold = false; });
  await expect(page.getByRole('heading', { name: 'Submission complete!' })).toBeVisible();
  await expect(page.getByRole('button', { name: 'View idea' })).toBeFocused();
  expect(await page.evaluate(() => window.__ux.submits)).toBe(1);
  expect(await page.evaluate(key => localStorage.getItem(key), draftKey)).toBeNull();
});

test('a bad image does not discard the good photos or block further edits', async ({ page }) => {
  await openDraft(page, { step: 2 });
  await page.locator('input[type=file]').first().setInputFiles([
    photoFile, { name: 'corrupt.png', mimeType: 'image/png', buffer: Buffer.from('not an image') }, photoFile,
  ]);
  await expect(page.getByRole('alert')).toContainText(/1 photo/);
  await expect(page.getByText('2 / 2')).toBeVisible();
  const caption = page.getByLabel('Caption for photo 2');
  await expect(caption).toHaveCSS('font-size', '16px');
  expect((await caption.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await caption.focus();
  await expect(caption).toHaveCSS('outline-style', 'solid');
  const dot = await page.getByRole('button', { name: 'Show photo 2' }).boundingBox();
  expect(Math.min(dot.width, dot.height)).toBeGreaterThanOrEqual(24);
  await page.reload();
  await expect(page.getByLabel('Caption for photo 2')).toHaveCount(1);
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByTestId('step-three-navigation').getByRole('button', { name: 'Next' }).click();
  const preview = page.getByRole('button', { name: 'Open photo 1' });
  await preview.focus();
  await preview.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Photo preview' })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(preview).toBeFocused();

  // Simulate a damaged entry alongside the two readable saved photos.
  await page.evaluate(key => {
    const saved = JSON.parse(localStorage.getItem(key));
    saved.photos.push(null);
    localStorage.setItem(key, JSON.stringify(saved));
  }, draftKey);
  await page.reload();
  await expect(page.getByText(/Some saved photos could not be restored/)).toBeVisible();
  await submit(page).click();
  await expect(page.getByRole('dialog', { name: 'Attach photos' })).toBeVisible();
  await expect(page.getByText(/^[12] \/ 2$/)).toBeVisible();
  await expect(page.getByLabel('Caption for photo 2')).toHaveCount(1);
  expect(await page.evaluate(() => window.__ux.submits)).toBe(0);
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  await expect(page.getByText(/Some saved photos could not be restored/)).toHaveCount(0);
});

test('description explains why Next is disabled and writing suggestions support a keyboard', async ({ page }) => {
  await openDraft(page, { step: 3, details: 'One word' });
  const details = page.locator('#input-details');
  await expect(details).toHaveAccessibleDescription(/at least three words/i);
  await expect(page.getByText(/at least three words/i)).toBeVisible();
  await details.fill(draft.details);
  const trigger = page.getByRole('button', { name: 'Auto improve' });
  await trigger.press('Enter');
  await expect(page.getByRole('menuitem', { name: /grammar/ })).toBeFocused();
  await page.keyboard.press('ArrowDown');
  await expect(page.getByRole('menuitem', { name: /clarity/ })).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.getByRole('dialog', { name: /Accept rewrite/ })).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await expect(details).toHaveValue(draft.details);
});

test('loss of confirmation retains the draft and warns before a manual retry', async ({ page }) => {
  await openDraft(page, { location: { ...draft.location, address: '' } });
  await page.evaluate(() => { window.__ux.unconfirmed = true; });
  await submit(page).click();
  const dialog = page.getByRole('dialog', { name: 'Submission unconfirmed' });
  await expect(dialog).toContainText('Check Browse before retrying');
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)), draftKey)).toMatchObject({ details: draft.details, step: 4 });
  await dialog.getByRole('button', { name: 'Edit details' }).click();
  await expect(submit(page)).toBeFocused();
  expect(await page.evaluate(() => window.__ux.submits)).toBe(1);
  await page.evaluate(() => { window.__ux.unconfirmed = false; });
  await submit(page).click();
  await expect(page.getByRole('heading', { name: 'Submission complete!' })).toBeVisible();
  expect(await page.evaluate(() => window.__submittedPayload.location.address)).toBe('32.780000, -96.800000');
});

test('checking Browse after an unconfirmed save refreshes ideas without another POST', async ({ page }) => {
  await openDraft(page);
  await page.evaluate(() => { window.__ux.unconfirmed = true; });
  await submit(page).click();
  const dialog = page.getByRole('dialog', { name: 'Submission unconfirmed' });
  await expect(dialog).toBeVisible();
  await page.evaluate(() => {
    window.__ux.items = [{ id: 'ack-lost', creationDate: '2026-10-19', content: { summary: 'Recently submitted crossing' },
      location: { latitude: 32.78, longitude: -96.8, address: 'Elm Street' } }];
  });
  await dialog.getByRole('button', { name: 'Go to browse' }).click();
  await page.getByRole('button', { name: 'List', exact: true }).click();
  await expect(page.getByText('Recently submitted crossing')).toBeVisible();
  expect(await page.evaluate(() => window.__ux.submits)).toBe(1);
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key))?.details, draftKey)).toBe(draft.details);
});

test('full photo storage still saves text and flags missing attachments after refresh', async ({ page }) => {
  await page.addInitScript(key => {
    const save = Storage.prototype.setItem;
    Storage.prototype.setItem = function (name, value) {
      if (name === key && JSON.parse(value).photos?.length) throw new DOMException('Storage full', 'QuotaExceededError');
      save.call(this, name, value);
    };
  }, draftKey);
  await openDraft(page, { step: 2 });
  await page.locator('input[type=file]').first().setInputFiles(photoFile);
  await expect(page.getByText(/Only the text and location/)).toBeVisible();
  await page.getByRole('button', { name: 'Next', exact: true }).click();
  const revised = 'Provide protected crossings at Elm and Harwood.';
  await page.locator('#input-details').fill(revised);
  await page.reload();
  await expect(page.locator('#input-details')).toHaveValue(revised);
  await expect(page.getByText(/photos did not fit/)).toBeVisible();
  await page.getByTestId('step-three-navigation').getByRole('button', { name: 'Next' }).click();
  await submit(page).click();
  await expect(page.getByRole('dialog', { name: 'Attach photos' })).toBeVisible();
  expect(await page.evaluate(() => window.__ux.submits)).toBe(0);
});
