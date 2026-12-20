import { test, expect } from '@playwright/test';
import { stagingSite, verifyArtifactInfo } from '../../scripts/verify-staging.js';

if (process.env.UX_STAGING_READS === '1') test.use({ trace: 'off', screenshot: 'off' });

test('read-only live map integration smoke', async ({ page, context }, info) => {
  test.skip(!process.env.UX_LIVE_URL, 'Explicit UX_LIVE_URL required; no live access in deterministic CI');
  await context.routeWebSocket('**/*', socket => socket.close());
  await context.route('**/*', route => {
    const req = route.request();
    // Strictly read-only. Some SDK telemetry POSTs will be blocked as well.
    return ['GET', 'HEAD'].includes(req.method()) ? route.continue() : route.abort('blockedbyclient');
  });
  await page.goto(process.env.UX_LIVE_URL);
  await expect(page.locator('[data-testid="persistent-map"] .gm-style')).toBeVisible({ timeout: 30000 });
  await expect(page.locator('.fake-map')).toHaveCount(0);
  const welcome = page.getByRole('dialog', { name: 'Welcome guide' });
  if (await welcome.isVisible()) {
    await info.attach('live-welcome.png', { body: await page.screenshot({ scale: 'css' }), contentType: 'image/png' });
    await welcome.getByRole('button', { name: 'Go to app' }).click();
    await expect(welcome).toBeHidden();
  }
  await info.attach('live-browse.png', { body: await page.screenshot({ scale: 'css' }), contentType: 'image/png' });
  await expect(page.getByRole('button', { name: 'List', exact: true })).toBeVisible();
  await page.getByRole('button', { name: 'List', exact: true }).click();
  await expect(page.getByRole('dialog', { name: 'Browse ideas' })).toBeVisible();
  await info.attach('live-map.png', { body: await page.screenshot({ scale: 'css' }), contentType: 'image/png' });
});

// Separate from the strictly GET/HEAD smoke. App Check exchanges a verification
// token via POST before it can fetch the list. Do not record those credentials.
async function rejectionCategory(response) {
  // Only inspect failures. Never attach raw bodies, headers, URLs or tokens.
  const { error } = await response.json().catch(() => ({})) || {};
  if (/attestation failed/i.test(error?.message)) return 'attestation rejected';
  if (error?.details?.some?.(detail => /^API_KEY_/.test(detail?.reason))) return 'key restriction';
  return error?.status === 'PERMISSION_DENIED' ? 'permission denied' : 'unclassified';
}

test.describe('verified staging reads', () => {
  test('list, detail, related services and return to list', async ({ page, context, request }, info) => {
    test.skip(process.env.UX_STAGING_READS !== '1' || !process.env.UX_LIVE_URL, 'Opt in explicitly on staging');
    test.setTimeout(180000);
    expect(new URL(process.env.UX_LIVE_URL).href).toBe(stagingSite + '/');
    const response = await request.get(stagingSite + '/build-info.json', { maxRedirects: 0 });
    expect(response.ok()).toBe(true);
    const build = await response.json();
    verifyArtifactInfo(build, build.buildCommit, build.apiBaseUrl);
    info.annotations.push({ type: 'staging-commit', description: build.buildCommit });
    const blockedWrites = [];
    await context.routeWebSocket('**/*', socket => socket.close());
    await context.route('**/*', route => {
      const req = route.request();
      const url = new URL(req.url());
      if (['GET', 'HEAD'].includes(req.method()) || (req.method() === 'OPTIONS'
        && ['GET', 'HEAD'].includes(req.headers()['access-control-request-method']))) return route.continue();
      if (['POST', 'OPTIONS'].includes(req.method()) && (
        (url.origin === 'https://www.google.com' && url.pathname.startsWith('/recaptcha/'))
        || (['https://content-firebaseappcheck.googleapis.com', 'https://firebaseappcheck.googleapis.com'].includes(url.origin)
          && url.pathname.includes('exchangeRecaptcha'))
        || (url.origin === 'https://firebaseinstallations.googleapis.com' && url.pathname.endsWith('/installations'))
      )) return route.continue();
      if (url.origin === build.apiBaseUrl) blockedWrites.push(req.method() + ' ' + url.pathname);
      return route.abort('blockedbyclient');
    });
    const services = [];
    const diagnostics = [];
    const listUrl = build.apiBaseUrl + '/api/public-improvements/suggestions';
    page.on('response', r => {
      const url = new URL(r.url());
      if (r.request().method() === 'GET' && url.origin + url.pathname === listUrl) services.push(['list', r.status()]);
      if (r.request().method() === 'POST' && url.hostname.includes('firebaseappcheck')) {
        services.push(['App Check', r.status()]);
        if (r.status() >= 400) diagnostics.push(rejectionCategory(r));
      }
    });
    await page.goto(stagingSite, { waitUntil: 'domcontentloaded' });
    const button = name => page.getByRole('button', { name, exact: true });
    await button('Go to app').click();
    await button('List').click();
    const first = page.locator('[data-idea-id], [data-suggestion-id]').first();
    const retry = button('Retry');
    await expect(first.or(retry).first()).toBeVisible({ timeout: 45000 });
    console.log('Staging reads', build.buildCommit, services, await Promise.all(diagnostics));
    if (await retry.isVisible()) {
      info.annotations.push({ type: 'initial-load-failed', description: JSON.stringify(services) });
      console.warn('Staging requested Retry after', services);
      // The Firebase provider throttles this session after rejection. The
      // smoke must fail visibly instead of reporting a successful cached read.
      expect(services.some(([name, status]) => name === 'App Check' && [403, 404].includes(status)),
        'App Check refused verification before the ideas API could be called').toBe(false);
      await retry.click();
    }
    await expect(first, JSON.stringify(services)).toBeVisible({ timeout: 45000 });
    expect(services).toContainEqual(['list', 200]);
    await first.click();
    const detail = page.getByRole('complementary', { name: 'Idea details' });
    await expect(detail).toBeVisible();
    await expect(detail).not.toHaveAttribute('aria-busy', 'true', { timeout: 30000 });
    for (const [section, suffix] of [['Representatives', '/representatives'], ['Streetmix', '/streetmix'], ['Recommended Actions', '/recommended-actions']]) {
      const read = page.waitForResponse(r => r.request().method() === 'GET'
        && new URL(r.url()).origin === build.apiBaseUrl && new URL(r.url()).pathname.endsWith(suffix));
      await button(section).click();
      expect((await read).ok(), section).toBe(true);
      await expect(button(section)).toHaveAttribute('aria-pressed', 'true');
    }
    await button('Close idea').click();
    await expect(first).toBeVisible();
    expect(blockedWrites).toEqual([]);
  });
});
