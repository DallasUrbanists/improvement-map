import { test, expect } from '@playwright/test';

const suggestion = {
  id: 'cold-start', content: { summary: 'Make the crossing safer' },
  location: { latitude: 32.78, longitude: -96.8 },
};

test.beforeEach(async ({ page, baseURL }) => {
  const appOrigin = new URL(baseURL).origin;
  await page.route('**/*', route => new URL(route.request().url()).origin === appOrigin
    ? route.continue() : route.abort('blockedbyclient'));
  // Exercise the production API module in a fresh browser, without mounting
  // the app (which would make its own competing startup requests).
  await page.route(new URL('/', baseURL).href, route => route.fulfill({
    contentType: 'text/html', body: '<html><body></body></html>',
  }));
  await page.route(/\/src\/services\/firebase(?:\.js)?(?:\?|$)/, route => route.fulfill({
    contentType: 'application/javascript', body: `
      const authVersion = { value: 0 };
      export function useAuth() { return {
        authVersion,
        waitForReady: async () => {
          if (!authVersion.value) {
            await new Promise(resolve => setTimeout(resolve, 50));
            authVersion.value++;
          }
        },
        getToken: async () => 'restored-user',
        getAppCheckToken: async () => {
          await new Promise(resolve => setTimeout(resolve, window.appCheckDelay || 0));
          if (window.changeIdentity) authVersion.value++;
          if (window.throttle) throw Object.assign(new Error('Internal SDK error'), window.throttle);
          if (window.failAppCheck) throw new Error('App Check unavailable');
          return 'fresh-app-check';
        },
      }; }
    `,
  }));
  await page.goto('/');
});

test('first Ideas request survives cold credentials and a slow API without Retry', { tag: '@critical' }, async ({ page }) => {
  let requests = 0;
  await page.route('**/api/public-improvements/suggestions', async route => {
    requests++;
    expect(route.request().headers()).toMatchObject({
      authorization: 'Bearer restored-user', 'x-firebase-appcheck': 'fresh-app-check',
    });
    await new Promise(resolve => setTimeout(resolve, 2200));
    await route.fulfill({ json: { data: [suggestion] } });
  });
  const result = await page.evaluate(async () => {
    localStorage.clear();
    window.appCheckDelay = 2200;
    const { getSuggestions } = await import('/src/services/api.js');
    return getSuggestions(false, { strict: true });
  });
  expect(result).toMatchObject([suggestion]);
  expect(requests).toBe(1);
  expect(await page.evaluate(() => JSON.parse(localStorage.getItem('improvement_map_cached_suggestions')).data)).toMatchObject([suggestion]);
});

test('identity changes during credential preparation still reject the request', async ({ page }) => {
  const error = await page.evaluate(async () => {
    window.changeIdentity = true;
    const { apiHeaders } = await import('/src/services/api.js');
    try { await apiHeaders(); } catch (error) { return { message: error.message, status: error.status }; }
  });
  expect(error).toEqual({ message: 'Authentication changed. Please try again.', status: 401 });
});

test('a failed initial credential lookup can be retried', async ({ page }) => {
  await page.route('**/api/public-improvements/suggestions', route => route.fulfill({ json: [suggestion] }));
  const result = await page.evaluate(async () => {
    const { getSuggestions } = await import('/src/services/api.js');
    window.failAppCheck = true;
    let failure;
    try { await getSuggestions(false, { strict: true }); } catch (error) {
      failure = { message: error.message, source: error.cause?.message, verificationFailed: error.verificationFailed };
    }
    window.failAppCheck = false;
    return { failure, items: await getSuggestions(true, { strict: true }) };
  });
  expect(result.failure).toEqual({
    message: expect.stringContaining('browser could not be verified'),
    source: 'App Check unavailable', verificationFailed: true,
  });
  expect(result.items).toMatchObject([suggestion]);
});

test('App Check rejection explains the block without sending ideas or leaking SDK errors', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { createSuggestion, getSuggestions } = await import('/src/services/api.js');
    let sends = 0;
    window.fetch = async () => { sends++; return Response.json({}); };
    const errors = [];
    for (const [code, httpStatus] of [['initial-throttle', 403], ['throttled', 403], ['throttled', 404], ['initial-throttle', 503]]) {
      window.throttle = { code: 'appCheck/' + code, customData: { httpStatus } };
      for (const request of [() => getSuggestions(true, { strict: true }), () => createSuggestion({})]) {
        await request().catch(err => errors.push([err.message, err.verificationFailed, !!err.outcomeUnknown]));
      }
    }
    return { sends, errors };
  });
  expect(result.sends).toBe(0);
  expect(result.errors).toHaveLength(8);
  result.errors.forEach(([message, failed, unknown], i) => {
    expect([failed, unknown]).toEqual([true, false]);
    expect(message).not.toContain('Internal SDK error');
    expect(message).toContain(i < 6 ? 'temporarily blocked' : 'try again in a few minutes');
  });
});

test('failed verification stops before the POST, even if credentials arrive late', async ({ page }) => {
  const state = await page.evaluate(async () => {
    const { createSuggestion } = await import('/src/services/api.js');
    let sends = 0;
    window.fetch = async () => { sends++; return Response.json({ id: 'late' }); };
    const schedule = window.setTimeout;
    window.setTimeout = (fn, delay, ...args) => schedule(fn, delay === 15000 ? 10 : delay, ...args);
    const error = await createSuggestion({}).catch(err => ({ name: err.name, unknown: !!err.outcomeUnknown }));
    await new Promise(resolve => schedule(resolve, 100));
    return { error, sends };
  });
  expect(state).toEqual({ error: { name: 'TimeoutError', unknown: false }, sends: 0 });
});

test('uncertain writes are never retried or assigned a fake ID', async ({ page }) => {
  const state = await page.evaluate(async () => {
    const { createSuggestion } = await import('/src/services/api.js');
    const schedule = window.setTimeout;
    window.setTimeout = (fn, delay, ...args) => schedule(fn, delay === 30000 ? 40 : delay, ...args);
    const outcomes = [];
    let sends = 0;
    let timedOut;
    for (const answer of [
      () => { throw new TypeError('Offline'); },
      () => Response.json({ data: {} }),
      () => new Response('Not JSON'),
      () => ({ ok: true, json: () => new Promise(() => {}) }),
      () => new Response(null, { status: 504 }),
      () => Response.json({ message: 'Check your input' }, { status: 400 }),
      () => Response.json({ data: { id: 42 } }),
    ]) {
      window.fetch = async (_, { signal }) => {
        sends++;
        timedOut = signal;
        return answer();
      };
      try { outcomes.push((await createSuggestion({})).id); }
      catch (error) { outcomes.push(error.outcomeUnknown ? (timedOut.aborted ? 'timeout' : 'unknown') : error.message); }
    }
    return { outcomes, sends };
  });
  expect(state).toEqual({ outcomes: ['unknown', 'unknown', 'unknown', 'timeout', 'unknown', 'Check your input', 42], sends: 7 });
});

test('signed uploads require both URLs and stalled uploads and assistance stop waiting', async ({ page }) => {
  const results = await page.evaluate(async () => {
    const api = await import('/src/services/api.js');
    const schedule = window.setTimeout;
    window.setTimeout = (fn, delay, ...args) => schedule(fn, delay >= 5000 ? 150 : delay, ...args);
    const output = [];
    for (const data of [
      { uploadUrl: 'https://uploads.test/one' },
      { uploadUrl: 'https://uploads.test/one', publicUrl: 'undefined' },
      { uploadUrl: 'not a URL', publicUrl: 'https://images.test/one' },
    ]) {
      window.fetch = async () => Response.json({ data });
      output.push(await api.requestPhotoUploadUrl({}).catch(error => error.message));
    }
    window.fetch = async () => new Promise(() => {});
    for (const request of [
      () => api.requestPhotoUploadUrl({}),
      () => api.uploadPhotoBinary('https://uploads.test/one', new Blob(['photo'])),
      () => api.generateSuggestionSummary('More shade here'),
      () => api.fixGrammarAndSpelling('More shade here'),
    ]) output.push(await request().catch(error => error.name));
    return output;
  });
  expect(results).toEqual([...Array(3).fill(expect.stringContaining('prepare the upload')), ...Array(4).fill('TimeoutError')]);
});

test('a malformed list cannot erase cached ideas or produce broken links', async ({ page }) => {
  const result = await page.evaluate(async suggestion => {
    const { getSuggestions } = await import('/src/services/api.js');
    window.fetch = async () => Response.json([null, suggestion, { error: 'No idea here' }]);
    const ideas = await getSuggestions(false, { strict: true });
    window.fetch = async () => Response.json({ message: 'Temporarily unavailable' });
    const error = await getSuggestions(true, { strict: true }).catch(err => err.message);
    return { ideas, error, cached: JSON.parse(localStorage.getItem('improvement_map_cached_suggestions')).data };
  }, suggestion);
  expect(result.ideas).toMatchObject([suggestion]);
  expect(result.error).toContain('not a list');
  expect(result.cached).toEqual(result.ideas);
});

test('newer results win and numeric list IDs open offline with their text route IDs', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const api = await import('/src/services/api.js');
    let release;
    const first = new Promise(resolve => { release = resolve; });
    let started;
    const ready = new Promise(resolve => { started = resolve; });
    window.fetch = () => { started(); return first; };
    const stale = api.getSuggestions(true, { strict: true });
    await ready;
    window.fetch = async () => Response.json([{ id: 44, summary: 'New result', createdAt: '2026-01-03' }]);
    await api.getSuggestions(true, { strict: true });
    release(Response.json([{ id: 44, summary: 'Old result' }]));
    await stale;
    let calls = 0;
    window.fetch = () => { calls++; throw new TypeError('Offline'); };
    const detail = await api.getSuggestionById('44');
    return {
      calls, detail, list: await api.getSuggestions(),
      cached: JSON.parse(localStorage.getItem('improvement_map_cached_suggestions')).data,
    };
  });
  expect(result.calls).toBe(0);
  expect(result.detail).toMatchObject({ id: 44, creationDate: '2026-01-03', content: { summary: 'New result' } });
  expect(result.cached).toEqual([result.detail]);
  expect(result.list).toEqual(result.cached);
});

test('invalid coordinates do not break distance calculations for all other ideas', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const { normalizedSuggestions } = await import('/src/services/suggestionData.js');
    const { sortSuggestionsByDistance } = await import('/src/services/geo.js');
    const ideas = normalizedSuggestions([
      { id: 1, location: { latitude: [32.75], longitude: -96.8 } },
      { id: 2, latitude: '', longitude: false },
      { id: 3, latitude: 100, longitude: 200 },
      { id: 4, latitude: '32.75', longitude: '-96.8' },
    ]);
    return sortSuggestionsByDistance(ideas, 32.75, -96.8).map(i => [i.id, i._formattedDistance]);
  });
  expect(result).toEqual([[4, '0 ft'], [1, ''], [2, ''], [3, '']]);
});

test('offline detail uses a valid saved row and respects explicit removal', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const api = await import('/src/services/api.js');
    localStorage.setItem('improvement_map_cached_suggestions', JSON.stringify({
      data: [null, {}, { id: 7, summary: 'Saved idea', photos: [null, { url: 'valid.webp' }], emoji: {} }],
    }));
    let calls = 0;
    window.fetch = async () => { calls++; throw new TypeError('Offline'); };
    const saved = await api.getSuggestionById('7');
    window.fetch = async () => new Response(null, { status: 410 });
    const removed = await api.getSuggestionById('7').catch(error => error.status);
    window.fetch = async () => { throw new TypeError('Offline'); };
    const retry = await api.getSuggestionById('7').catch(error => error.message);
    return { calls, saved, removed, retry, list: await api.getSuggestions(true) };
  });
  expect(result).toMatchObject({ calls: 1, removed: 410, retry: 'Offline', list: [], saved: {
    id: 7, content: { summary: 'Saved idea', photos: [{ url: 'valid.webp' }] }, emoji: '', location: { address: '' },
  } });
});

test('an ID-only receipt can open immediately without retaining the submitted email', async ({ page }) => {
  const result = await page.evaluate(async () => {
    const api = await import('/src/services/api.js');
    window.fetch = async () => Response.json({ data: { id: 91 } });
    await api.createSuggestion({
      content: { summary: 'Add a path' }, author: { name: 'Neighbor', email: 'someone@example.org' },
      location: { latitude: 32.75, longitude: -96.75 },
    });
    window.fetch = async () => Response.json({ data: [] });
    await api.getSuggestions(true, { strict: true });
    window.fetch = () => { throw new TypeError('Offline'); };
    return api.getSuggestionById('91');
  });
  expect(result.content.summary).toBe('Add a path');
  expect(result.author).toEqual({ name: 'Neighbor' });
  expect(result.location.latitude).toBe(32.75);
});
