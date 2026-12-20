import { test, expect, draftKey, draft, items } from './fixture.js';
import AxeBuilder from '@axe-core/playwright';

async function failMap(page) {
  await page.addInitScript(key => {
    const draft = JSON.parse(localStorage.getItem(key));
    draft.location = { latitude: null, longitude: null, address: '' };
    localStorage.setItem(key, JSON.stringify(draft));
    window.google.maps.Map = class { constructor() { throw Error('Maps unavailable'); } };
  }, draftKey);
}

test('map outage and denied GPS still permit an idea at explicitly entered coordinates', async ({ page }, info) => {
  await failMap(page);
  await page.goto('/?view=map');
  await expect(page.getByText(/map could not be loaded/)).toBeVisible();
  await page.getByRole('button', { name: 'New', exact: true }).click();
  const dialog = page.getByRole('dialog', { name: 'Set your location' });
  const confirm = dialog.getByRole('button', { name: 'Set pin and continue' });
  await expect(confirm).toBeDisabled();
  await dialog.getByRole('button', { name: 'Use my location' }).click();
  await expect(dialog.getByRole('status')).toContainText('location is unavailable');
  const field = dialog.getByRole('textbox', { name: 'Latitude, longitude' });
  await field.fill('91, -96.8');
  await expect(field).toHaveAttribute('aria-invalid', 'true');
  await expect(confirm).toBeDisabled();
  await field.fill('32.781234, -96.812345');
  await expect(confirm).toBeEnabled();
  await expect(confirm).toBeInViewport();
  await page.screenshot({ path: info.outputPath('manual-pin.png'), scale: 'css' });
  const scan = await new AxeBuilder({page}).include('.manual-location').analyze();
  expect(scan.violations.map(rule => rule.id)).toEqual([]);
  await confirm.click();
  await page.getByRole('button', { name: 'Skip photos', exact: true }).click();
  await page.getByTestId('step-three-navigation').getByRole('button', { name: 'Next', exact: true }).click();
  await page.getByTestId('step-four-navigation').getByRole('button', { name: 'Submit', exact: true }).click();
  await expect(page.getByRole('heading', { name: 'Submission complete!' })).toBeVisible();
  await expect(dialog).toHaveCount(0);
  expect(await page.evaluate(() => window.__submittedPayload)).toMatchObject({
    location: { latitude: 32.781234, longitude: -96.812345, address: '32.781234, -96.812345' },
    content: { details: draft.details },
  });
});

test('a late GPS response cannot overwrite typed coordinates and zero is valid', async ({ page }) => {
  await failMap(page);
  await page.goto('/submit');
  const dialog = page.getByRole('dialog', { name: 'Set your location' });
  await expect(dialog).toBeVisible();
  await page.evaluate(() => { navigator.geolocation.getCurrentPosition = success => { window.gpsSuccess = success; }; });
  await dialog.getByRole('button', { name: 'Use my location' }).click();
  const field = dialog.getByRole('textbox');
  await field.fill('0, 0');
  await page.evaluate(() => window.gpsSuccess({ coords: { latitude: 32, longitude: -96 } }));
  await expect(field).toHaveValue('0, 0');
  await dialog.getByRole('button', { name: 'Use my location' }).click();
  await expect(dialog.getByRole('button', { name: 'Set pin and continue' })).toBeDisabled();
  await field.press('Enter');
  await expect(dialog).toBeVisible();
  await page.evaluate(() => window.gpsSuccess({ coords: { latitude: 32.777, longitude: -96.797 } }));
  await expect(field).toHaveValue('32.777, -96.797');
  await field.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Attach photos' })).toBeVisible();
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)).location, draftKey)).toMatchObject({
    latitude: 32.777, longitude: -96.797,
  });
});

test('a stalled or throwing GPS provider leaves manual pin entry and Retry available', async ({ page }) => {
  await failMap(page);
  await page.goto('/submit');
  const dialog = page.getByRole('dialog', { name: 'Set your location' });
  const locate = dialog.getByRole('button', { name: 'Use my location' });
  const field = dialog.getByRole('textbox');
  await field.fill('32.75, -96.8');
  await page.evaluate(() => {
    const schedule = window.setTimeout;
    window.setTimeout = (fn, ms, ...args) => schedule(fn, ms === 10000 ? 120 : ms, ...args);
    navigator.geolocation.getCurrentPosition = success => { window.latePosition = success; };
  });
  await locate.click();
  await expect(dialog.getByText(/Your location is unavailable/)).toBeVisible();
  await expect(locate).toBeEnabled();
  await page.evaluate(() => {
    window.latePosition({ coords: { latitude: 38, longitude: -96 } });
    navigator.geolocation.getCurrentPosition = () => { throw new Error('Not allowed'); };
  });
  await locate.click();
  await expect(locate).toBeEnabled();
  await expect(field).toHaveValue('32.75, -96.8');
  await field.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Attach photos' })).toBeVisible();
});

test('search has keyboard navigation, dismissal, typed coordinates and failure recovery', async ({ page }) => {
  await page.goto('/?view=list');
  const input = page.getByRole('textbox', { name: 'Search address or neighborhood', exact: true });
  if (page.viewportSize().width < 1024) await expect(input).toHaveAttribute('placeholder', 'Search address');
  await input.fill('Main St');
  const option = page.getByRole('button', { name: /Go to Searched address/ });
  await expect(option).toBeVisible();
  await expect(page.locator('.style-settings-launch')).toBeHidden();
  await input.press('ArrowDown');
  await expect(option).toBeFocused();
  await option.press('Escape');
  await expect(input).toBeFocused();
  await expect(option).toHaveCount(0);
  await expect(page.locator('.style-settings-launch')).toBeVisible();
  await expect(page.getByRole('dialog', { name: 'Browse ideas' })).toBeVisible();
  await input.fill('32.777, -96.797');
  await input.press('Enter');
  await expect(page.getByRole('dialog', { name: 'Browse ideas' })).toHaveCount(0);
  const center = () => page.evaluate(async () => (await import('/src/services/sharedBrowseMap.js')).sharedBrowseMap.value.map.getCenter().toJSON());
  await expect.poll(center).toEqual({lat: 32.777, lng: -96.797});
  await page.evaluate(() => {
    window.google.maps.places.AutocompleteService = class { getPlacePredictions() { throw Error('Places offline'); } };
    window.google.maps.Geocoder = class { geocode(_, callback) { callback([], 'ZERO_RESULTS'); } };
  });
  await input.fill('Unknown place');
  await expect(page.getByText(/No locations found/)).toBeVisible();
  await page.getByTestId('persistent-map').click({ position: { x: 50, y: 180 } });
  await expect(page.getByText(/No locations found/)).toHaveCount(0);
  await page.evaluate(() => {
    window.google.maps.Geocoder = class { geocode(_, callback) { callback(null, 'REQUEST_DENIED'); } };
  });
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect(page.getByText(/Address search is unavailable/)).toBeVisible();
  await page.evaluate(() => {
    window.google.maps.Geocoder = class {
      geocode(_, callback) {
        callback([{ formatted_address:'Recovered', geometry: { location:new window.google.maps.LatLng(32.8, -96.7) } }], 'OK');
      }
    };
  });
  await page.getByRole('button', { name: 'Search', exact: true }).click();
  await expect.poll(center).toEqual({lat: 32.8, lng: -96.7});
});

test('a late place lookup cannot move the map after a newer gesture', async ({ page }) => {
  await page.goto('/?view=map');
  const input = page.getByRole('textbox', { name: /Search address/ });
  await input.fill('Main street');
  const option = page.getByRole('button', { name: /Go to Searched address/ });
  await expect(option).toBeVisible();
  await page.evaluate(() => {
    window.google.maps.Geocoder = class {
      geocode(_, callback) {
        window.completePlace = () => callback([{
          formatted_address: 'Earlier location',
          geometry: { location: new window.google.maps.LatLng(32.712, -96.712) },
        }], 'OK');
      }
    };
  });
  await option.click();
  await expect.poll(() => page.evaluate(() => !!window.completePlace)).toBe(true);
  await page.getByTestId('persistent-map').click({ position: { x: 50, y: 180 } });
  await expect(page.getByText('Searching…', { exact: true })).toHaveCount(0);
  const center = await page.evaluate(async () => {
    const { map } = (await import('/src/services/sharedBrowseMap.js')).sharedBrowseMap.value;
    map.setCenter({ lat: 32.8, lng: -96.8 });
    window.completePlace();
    await new Promise(requestAnimationFrame);
    return map.getCenter().toJSON();
  });
  expect(center).toEqual({ lat: 32.8, lng: -96.8 });
});

test('Retry rebuilds the map after a failure partway through SDK initialization', async ({ page }) => {
  await page.addInitScript(() => {
    const InfoWindow = window.google.maps.InfoWindow;
    window.google.maps.InfoWindow = class {
      constructor() {
        window.google.maps.InfoWindow = InfoWindow;
        throw Error('Failed on the first load');
      }
    };
  });
  await page.goto('/?view=map');
  await page.getByRole('button', { name: 'Try loading the map again' }).click();
  await expect(page.getByText(/map could not be loaded/)).toHaveCount(0);
  await expect(page.locator('[data-testid="persistent-map"] .gm-style')).toHaveCount(1);
  await page.getByRole('button', { name: 'New', exact: true }).click();
  await expect(page.getByTestId('pin-and-continue')).toBeEnabled();
});

test('Back to Locate restores the pin after the description tray offsets the camera', async ({ page }) => {
  await page.setViewportSize({ width: 820, height: 1180 });
  await page.goto('/submit');
  const confirm = page.getByTestId('pin-and-continue');
  await expect(confirm).toBeEnabled();
  await page.evaluate(() => {
    window.google.maps.Map.prototype.panBy = function (x, y) {
      this.setCenter({ lat: this.getCenter().lat() - y / 10000, lng: this.getCenter().lng() + x / 10000 });
    };
  });
  const center = () => page.evaluate(async () => {
    const { map } = (await import('/src/services/sharedBrowseMap.js')).sharedBrowseMap.value;
    return map.getCenter().toJSON();
  });
  const before = await center();
  await confirm.click();
  await page.getByRole('button', { name: 'Skip photos' }).click();
  await expect.poll(center).not.toEqual(before);
  const back = page.getByRole('button', { name: 'Back', exact: true });
  await page.getByTestId('step-three-navigation').getByRole('button', { name: 'Back', exact: true }).click();
  await page.getByRole('dialog', { name: 'Attach photos' }).getByRole('button', { name: 'Back', exact: true }).click();
  await expect(back).toHaveCount(0);
  await expect(confirm).toBeEnabled();
  await expect.poll(center, { timeout: 5000 }).toEqual(before);
  await confirm.click();
  await expect(page.getByRole('dialog', { name: 'Attach photos' })).toBeVisible();
  expect(await page.evaluate(key => JSON.parse(localStorage.getItem(key)).location, draftKey))
    .toMatchObject({ latitude: before.lat, longitude: before.lng });
});

test('a saved list remains usable during an outage and Retry replaces it', async ({page}) => {
  await page.addInitScript(item => {
    window.__ux.listFail = true;
    localStorage.setItem('improvement_map_cached_suggestions', JSON.stringify({ data: [null, item] }));
  }, items[1]);
  await page.goto('/?view=list');
  await expect(page.getByText(/Showing saved results/)).toBeVisible();
  await expect(page.getByText('Suggestion 2', { exact: true })).toBeVisible();
  await expect(page.getByText('Suggestion 1', { exact: true })).toHaveCount(0);
  await page.getByRole('tab', { name: 'Nearby' }).click();
  await expect(page.getByText(/Your location is unavailable/)).toBeVisible();
  await expect(page.getByRole('button', { name: 'Retry location' })).toBeEnabled();
  await page.evaluate(() => { window.__ux.listFail = false; window.__ux.hold = true; });
  await page.getByRole('button', { name: 'Retry', exact: true }).click();
  await expect(page.getByText('Refreshing ideas…')).toBeVisible();
  await expect(page.getByText('Suggestion 2', { exact: true })).toBeVisible();
  await page.evaluate(() => { window.__ux.hold = false; });
  await expect(page.getByText(/Showing saved results/)).toHaveCount(0);
  await expect(page.getByText('Suggestion 1', { exact: true })).toBeVisible();
});
