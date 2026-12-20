import { idea } from './fixtures.js';

const operations = new Map();
let scenario = { state: 'empty', delayMs: 0, failWrites: false };
let initialReadCompleted = false;
const storageKey = id => `streetmix-operation-v1:${id}`;
export const streetmixPath = id => `/api/suggestions/${encodeURIComponent(id)}/streetmix`;
export function safeStreetmixUrl(value) {
  try { const url = new URL(value); return url.origin === 'https://streetmix.net' && /^\/-\/\d+$/.test(url.pathname) && !url.username && !url.password && !url.search && !url.hash && url.href === `${url.origin}${url.pathname}` ? url.href : ''; }
  catch { return ''; }
}
export function safePresentationStreetmixUrl(value) { return Boolean(safeStreetmixUrl(value)); }
export function canReplaceStreetmix(suggestion, user, staff) {
  if (!user) return false;
  return Boolean(staff || [suggestion.author?.uid, suggestion.authorUid, suggestion.authorId, suggestion.userId, suggestion.createdBy].some(id => typeof id === 'string' && id === user.uid)
    || (user.emailVerified && user.email && suggestion.author?.email?.toLowerCase() === user.email.toLowerCase()));
}
async function wait(signal) {
  if (signal?.aborted) throw Object.assign(new Error('Cancelled'), { name: 'AbortError' });
  if (scenario.delayMs) await new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, scenario.delayMs);
    signal?.addEventListener('abort', () => { clearTimeout(timer); reject(Object.assign(new Error('Cancelled'), { name: 'AbortError' })); }, { once: true });
  });
  if (scenario.state === 'error') throw new Error('Streetmix is unavailable in this catalog scenario.');
}
export async function streetmixRequest(path, { operation, signal } = {}) {
  await wait(signal);
  if (!operation && /\/requests\/[^/]+$/.test(path) && scenario.state === 'pending') {
    return { body: { requestId: 'catalog-request-1', status: 'generating' }, status: 200, etag: 'catalog-v1', retryMs: 0 };
  }
  if (!operation) initialReadCompleted = true;
  if (scenario.failWrites && operation) return { body: { message: 'Streetmix is unavailable in this catalog scenario.' }, status: 503, etag: null, retryMs: 0 };
  if (!operation && scenario.state === 'empty') return { body: { streetmix: null, result: null, activeRequest: null }, status: 200, etag: 'catalog-v1', retryMs: 0 };
  if (!operation && ['pending', 'expired'].includes(scenario.state)) {
    return { body: { streetmix: null, result: null, activeRequest: { requestId: 'catalog-request-1', status: scenario.state === 'pending' ? 'generating' : 'expired' } }, status: 200, etag: 'catalog-v1', retryMs: 0 };
  }
  if (!operation && scenario.state === 'unauthorized-selection') {
    return { body: { streetmix: null, result: null, activeRequest: { requestId: 'catalog-request-1', status: 'awaiting_selection', operation: 'regenerate', selectionExpiresAt: '2099-01-01T00:00:00.000Z', candidates: [{ osmWayId: 123, name: 'Elm Street', distanceMeters: 12, geometry: [] }], coordinate: idea.location } }, status: 200, etag: 'catalog-v1', retryMs: 0 };
  }
  if (!operation && scenario.state === 'success') {
    const saved = { id: 'streetmix-1', streetmixUrl: 'https://streetmix.net/-/424242', createdAt: '2026-10-01T12:00:00Z' };
    return { body: { streetmix: saved, result: saved, activeRequest: null }, status: 200, etag: 'catalog-v1', retryMs: 0 };
  }
  if (path.endsWith('/selection')) return { body: { requestId: 'catalog-request-1', status: 'completed' }, status: 200, etag: 'catalog-v1', retryMs: 0 };
  return { body: { requestId: 'catalog-request-1', status: scenario.state === 'expired' ? 'expired' : scenario.state === 'pending' ? 'generating' : 'failed', ...(scenario.state === 'pending' ? { candidates: [{ osmWayId: 123, name: 'Elm Street', distanceMeters: 12, geometry: [] }], coordinate: idea.location } : {}) }, status: 202, etag: 'catalog-v1', retryMs: 0 };
}
export async function fetchStreetmixThumbnail() {
  if (scenario.state === 'error') throw new Error('Preview unavailable.');
  return new Blob([Uint8Array.from([137, 80, 78, 71, 13, 10, 26, 10])], { type: 'image/png' });
}
export function readStreetmixOperation(id) { return operations.get(storageKey(id)) || null; }
export function saveStreetmixOperation(id, value) {
  if (scenario.failWrites) throw new Error('Catalog operation storage is unavailable.');
  if (value) operations.set(storageKey(id), structuredClone(value)); else operations.delete(storageKey(id));
}
export function configureStreetmixScenario(value = {}) { scenario = { ...scenario, ...value }; initialReadCompleted = false; }
export function streetmixInitialReadCompleted() { return initialReadCompleted; }
export function resetStreetmix() { operations.clear(); scenario = { state: 'empty', delayMs: 0, failWrites: false }; initialReadCompleted = false; }
