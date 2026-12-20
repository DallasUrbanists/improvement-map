import { getCachedSuggestions, setCachedSuggestions } from './storage';
import { useAuth } from './firebase.js';
import { API_BASE_URL } from './apiBaseUrl.js';
import { withDeadline } from './deadline.js';
import { normalizeSuggestion, normalizedSuggestions } from './suggestionData.js';

export { API_BASE_URL };

const API_KEY = import.meta.env.VITE_API_KEY;

export async function apiHeaders(headers = {}) {
  try {
    return await withDeadline(15000, 'Browser verification timed out. Please try again.', () => prepareHeaders(headers));
  } catch (error) {
    if (error.name === 'TimeoutError') error.verificationFailed = true;
    throw error;
  }
}

async function prepareHeaders(headers) {
  const { waitForReady, getToken, getAppCheckToken, authVersion } = useAuth();
  // Initial auth restoration is expected, rather than an identity change mid-request.
  await waitForReady();
  const version = authVersion.value;
  const token = await getToken();
  let appCheckToken;
  try {
    appCheckToken = await getAppCheckToken();
  } catch (cause) {
    // Verification providers can throttle retries. Avoid exposing raw SDK
    // errors or implying that a request reached the ideas service.
    const blocked = ['appCheck/initial-throttle', 'appCheck/throttled'].includes(cause?.code)
      && [403, 404].includes(Number(cause.customData?.httpStatus));
    const message = blocked
      ? 'This browser could not be verified. Verification is temporarily blocked. Try later or use another browser.'
      : 'This browser could not be verified. Please try again in a few minutes.';
    throw Object.assign(new Error(message, { cause }), {
      verificationFailed: true,
    });
  }
  if (version !== authVersion.value) throw Object.assign(new Error('Authentication changed. Please try again.'), { status: 401 });
  return {
    ...headers,
    ...(API_KEY ? { 'X-API-Key': API_KEY } : {}),
    ...(appCheckToken ? { 'X-Firebase-AppCheck': appCheckToken } : {}),
    ...(token ? { Authorization: `Bearer ${token}` } : {})
  };
}

// In-memory cache
let suggestionsCache = null;
let suggestionsCacheTimestamp = 0;
let listRequest = 0;
const CACHE_TTL_MS = 25000; // 25 seconds TTL
const SUGGESTIONS_TIMEOUT_MS = 15000;

const itemCache = new Map();
let latestReceipt = null;

// Sample mock items for demo / fallback when offline or CORS blocked during local dev
const SEED_SUGGESTIONS = [
//   {
//     id: 'demo-sug-1',
//     author: { name: 'Elena Rostova', email: 'elena@dallasurbanists.org' },
//     content: {
//       summary: 'Protected bidirectional bike lane on Main Street',
//       details: 'Install concrete jersey barriers and dedicated bike traffic signals connecting Downtown with Deep Ellum to protect cyclists from fast turning traffic.',
//       photos: [
//         {
//           url: 'https://images.unsplash.com/photo-1571068316344-75bc76f77890?auto=format&fit=crop&w=800&q=80',
//           caption: 'Existing lack of barrier protection on Main St',
//           timestamp: new Date(Date.now() - 3600000 * 4).toISOString()
//         }
//       ]
//     },
//     location: {
//       latitude: 32.7812,
//       longitude: -96.7932,
//       address: 'Main St & S Harwood St, Dallas, TX 75201',
//       description: 'Between St Paul St and Good Latimer Expy'
//     },
//     createdAt: new Date(Date.now() - 3600000 * 4).toISOString(),
//     status: 'open'
//   },
//   {
//     id: 'demo-sug-2',
//     author: { name: 'Marcus Vance', email: 'marcus@dallasurbanists.org' },
//     content: {
//       summary: 'High-visibility raised crosswalk and curb bulb-outs',
//       details: 'Pedestrians crossing to the transit center experience dangerous close calls due to wide turn radii. Add curb extensions and raised crosswalks.',
//       photos: [
//         {
//           url: 'https://images.unsplash.com/photo-1544620347-c4fd4a3d5957?auto=format&fit=crop&w=800&q=80',
//           caption: 'High pedestrian conflict zone near transit stop',
//           timestamp: new Date(Date.now() - 3600000 * 12).toISOString()
//         }
//       ]
//     },
//     location: {
//       latitude: 32.7767,
//       longitude: -96.7970,
//       address: 'Commerce St & S Akard St, Dallas, TX',
//       description: 'Opposite Pegasus Plaza entrance'
//     },
//     createdAt: new Date(Date.now() - 3600000 * 12).toISOString(),
//     status: 'open'
//   },
//   {
//     id: 'demo-sug-3',
//     author: { name: 'Sarah Lin', email: 'sarah.lin@example.com' },
//     content: {
//       summary: 'Shaded bus shelter and real-time arrival display',
//       details: 'This bus stop serves 4 major routes with no tree canopy or shade shelter, leaving riders exposed in 100°F summer heat.',
//       photos: [
//         {
//           url: 'https://images.unsplash.com/photo-1570125909232-eb263c188f7e?auto=format&fit=crop&w=800&q=80',
//           caption: 'Current unshaded bus stop pole',
//           timestamp: new Date(Date.now() - 3600000 * 28).toISOString()
//         }
//       ]
//     },
//     location: {
//       latitude: 32.7885,
//       longitude: -96.8045,
//       address: 'Ross Ave & N Field St, Dallas, TX',
//       description: 'Northwest corner bus stop #402'
//     },
//     createdAt: new Date(Date.now() - 3600000 * 28).toISOString(),
//     status: 'open'
//   },
//   {
//     id: 'demo-sug-4',
//     author: { name: 'Jamal Washington', email: 'jamal.w@example.com' },
//     content: {
//       summary: 'Daylighting intersections with bike corrals',
//       details: 'Remove 1 car parking space before each pedestrian crosswalk and install public bike parking to ensure sightlines for approaching drivers.',
//       photos: []
//     },
//     location: {
//       latitude: 32.7845,
//       longitude: -96.7880,
//       address: 'Elm St & N Good Latimer Expy, Dallas, TX',
//       description: 'Deep Ellum entrance intersection'
//     },
//     createdAt: new Date(Date.now() - 3600000 * 50).toISOString(),
//     status: 'open'
//   }
];

// Pre-seed itemCache with demo suggestions
SEED_SUGGESTIONS.forEach(item => {
  itemCache.set(String(item.id), item);
});

/**
 * Fetch all suggestions with caching and fallback
 * @param {boolean} forceRefresh
 * @returns {Promise<Array>}
 */
export async function getSuggestions(forceRefresh = false, { strict = false } = {}) {
  const now = Date.now();
  if (!forceRefresh && suggestionsCache && (now - suggestionsCacheTimestamp) < CACHE_TTL_MS) {
    return suggestionsCache;
  }

  const request = ++listRequest;
  try {
    // A cold App Check initialization can take several seconds. Give the API
    // its own time budget only once credentials are ready.
    const headers = await apiHeaders({ 'Accept': 'application/json' });
    const payload = await withDeadline(SUGGESTIONS_TIMEOUT_MS, 'Loading ideas timed out.', async signal => {
      const response = await fetch(`${API_BASE_URL}/api/public-improvements/suggestions`, { headers, signal });
      if (!response.ok) throw new Error(`API returned HTTP ${response.status}`);
      return response.json();
    });

    const items = Array.isArray(payload) ? payload : (payload?.data ?? payload?.items ?? payload?.suggestions);
    if (!Array.isArray(items)) throw new Error('The ideas response was not a list.');
    const normalized = normalizedSuggestions(items);
    if (items.length && !normalized.length) throw new Error('No valid ideas in the response.');

    // Merge with any demo seeds if empty
    const result = normalized.length > 0 ? normalized : SEED_SUGGESTIONS;

    // A slower request must not roll back a newer Retry or completed save.
    if (request !== listRequest) return result;
    suggestionsCache = result;
    suggestionsCacheTimestamp = Date.now();
    setCachedSuggestions(result);

    // The API returns numbers, routes supply strings. Rebuild this index so
    // an idea removed from a refreshed public list does not linger in memory.
    itemCache.clear();
    result.forEach(item => {
      itemCache.set(String(item.id), item);
    });
    // A refresh just after a save can precede the list index update. Keep the
    // author's short-lived receipt available to the success screen only.
    if (latestReceipt && (itemCache.has(latestReceipt.key) || latestReceipt.expires <= Date.now())) {
      latestReceipt = null;
    }

    return result;
  } catch (error) {
    if (strict) throw error;
    console.warn('API getSuggestions error (falling back to storage/seed cache):', error.message);
    const cached = normalizedSuggestions(getCachedSuggestions()?.data);
    return cached.length ? cached : SEED_SUGGESTIONS;
  }
}

/**
 * Fetch a single suggestion by ID
 * @param {string} id
 * @returns {Promise<Object>}
 */
export async function getSuggestionById(id, forceRefresh = false) {
  if (!id) throw new Error('Suggestion ID is required');

  // Explicit refreshes use the submissions API so only this record is fetched.
  if (forceRefresh) {
    const headers = await apiHeaders({ 'Accept': 'application/json' });
    const item = await withDeadline(8000, 'Refreshing the idea timed out.', async signal => {
      const response = await fetch(`${API_BASE_URL}/api/suggestions/${encodeURIComponent(id)}`, {
        method: 'GET',
        headers, signal,
      });
      if (!response.ok) throw new Error(`Submission refresh failed (HTTP ${response.status})`);
      const payload = await response.json();
      return normalizeSuggestion(payload.submission || payload.data || payload);
    });
    if (!item || String(item.id) !== String(id)) throw new Error('The requested idea was not returned.');
    itemCache.set(String(id), item);
    return item;
  }

  const key = String(id);
  if (itemCache.has(key)) return itemCache.get(key);
  if (latestReceipt?.key === key && latestReceipt.expires > Date.now()) return latestReceipt.idea;

  try {
    const headers = await apiHeaders({ 'Accept': 'application/json' });
    const item = await withDeadline(8000, 'Loading the idea timed out.', async signal => {
      const response = await fetch(`${API_BASE_URL}/api/public-improvements/suggestions/${encodeURIComponent(id)}`, {
        headers, signal,
      });
      if (!response.ok) {
        throw Object.assign(new Error(`Suggestion not found (HTTP ${response.status})`), { status: response.status });
      }
      const data = await response.json();
      return normalizeSuggestion(data.data || data);
    });
    if (!item || String(item.id) !== String(id)) throw new Error('The requested idea was not returned.');
    itemCache.set(key, item);
    return item;
  } catch (error) {
    if (error.status === 410) {
      // A later offline load must not resurrect a known removal.
      listRequest++;
      const keep = item => String(item.id) !== key;
      itemCache.delete(key);
      if (latestReceipt?.key === key) latestReceipt = null;
      if (suggestionsCache) suggestionsCache = suggestionsCache.filter(keep);
      const saved = normalizedSuggestions(getCachedSuggestions()?.data);
      if (saved.some(item => !keep(item))) setCachedSuggestions(saved.filter(keep));
    }
    if ([401, 403, 404, 410].includes(error.status)) throw error;
    console.warn(`Error fetching suggestion ${id}, checking cached pool:`, error.message);
    // Don't wait through a second verification and list timeout. Browse
    // already loads the list, and a future explicit Retry should use the API.
    const saved = normalizedSuggestions(getCachedSuggestions()?.data);
    const found = itemCache.get(key) || saved.find(item => String(item.id) === key);
    if (found) return found;
    throw error;
  }
}

/**
 * Fetch current representatives linked to a suggestion's stored boundaries.
 * @param {string|number} suggestionId
 * @returns {Promise<Array<Object>>}
 */
export async function getSuggestionRepresentatives(suggestionId) {
  const id = Number(suggestionId);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new Error('Suggestion ID must be a positive integer.');
  }

  const headers = await apiHeaders({ Accept: 'application/json' });
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);
  try {
    const url = API_BASE_URL + '/api/public-improvements/suggestions/' + encodeURIComponent(id) + '/representatives?limit=500';
    const response = await fetch(url, {
      headers,
      signal: controller.signal,
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(payload?.message || 'Unable to load representatives (HTTP ' + response.status + ').');
    }
    if (!Array.isArray(payload)) {
      throw new Error('The representatives response was not a list.');
    }
    return payload.filter(Boolean);
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('Loading representatives timed out. Please try again.');
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}
/**
 * Fetch boundary records associated with a suggestion.
 * @param {string|number} suggestionId
 * @returns {Promise<Array<Object>>}
 */
export async function getSuggestionBoundaries(suggestionId) {
  const id = Number(suggestionId);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new Error('Suggestion ID must be a positive integer.');
  }

  const headers = await apiHeaders({ Accept: 'application/json' });
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);
  try {
    const url = API_BASE_URL + '/api/public-improvements/suggestions/' + encodeURIComponent(id) + '/boundaries';
    const response = await fetch(url, {
      headers,
      signal: controller.signal,
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(payload?.message || 'Unable to load boundaries (HTTP ' + response.status + ').');
    }
    if (!Array.isArray(payload?.data)) {
      throw new Error('The boundaries response was not a list.');
    }
    return payload.data.filter(Boolean);
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('Loading boundaries timed out. Please try again.');
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}
/**
 * Fetch non-expired recommended actions linked to a suggestion.
 * @param {string|number} suggestionId
 * @returns {Promise<Array<Object>>}
 */
export async function getSuggestionRecommendedActions(suggestionId, { signal } = {}) {
  const id = Number(suggestionId);
  if (!Number.isSafeInteger(id) || id < 1) {
    throw new Error('Suggestion ID must be a positive integer.');
  }

  const headers = await apiHeaders({ Accept: 'application/json' });
  signal?.throwIfAborted();
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 8000);
  try {
    const url = API_BASE_URL + '/api/public-improvements/suggestions/' + encodeURIComponent(id) + '/recommended-actions';
    const response = await fetch(url, {
      headers,
      signal: signal ? AbortSignal.any([signal, controller.signal]) : controller.signal,
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(payload?.message || 'Unable to load recommended actions (HTTP ' + response.status + ').');
    }
    if (!Array.isArray(payload?.data)) {
      throw new Error('The recommended actions response was not a list.');
    }
    return payload.data;
  } catch (error) {
    if (error.name === 'AbortError') {
      throw new Error('Loading recommended actions timed out. Please try again.');
    }
    throw error;
  } finally {
    clearTimeout(timeoutId);
  }
}
/** Match approved catalog actions without attaching or persisting them on the server. */
export async function matchSuggestionRecommendations(input, { signal } = {}) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 120000);
  try {
    const response = await fetch(`${API_BASE_URL}/api/recommendables/match`, {
      method: 'POST', headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
      body: JSON.stringify(input), signal: signal ? AbortSignal.any([signal, controller.signal]) : controller.signal,
    });
    const payload = await response.json().catch(() => null);
    if (!response.ok) throw new Error(payload?.message || `Unable to generate recommendations (HTTP ${response.status}).`);
    if (!Array.isArray(payload?.data)) throw new Error('The recommendations response was not a list.');
    return payload.data;
  } catch (error) {
    if (controller.signal.aborted) throw new Error('Generating recommendations timed out. Please try again.');
    throw error;
  } finally { clearTimeout(timeout); }
}
function isUploadUrl(value) {
  if (typeof value !== 'string' || !/^https?:\/\//i.test(value)) return false;
  try {
    const url = new URL(value);
    return Boolean(url.hostname) && !url.username && !url.password;
  } catch {
    return false;
  }
}

/**
 * Request signed GCS upload URL from API
 * @param {Object} param0
 * @returns {Promise<{ uploadUrl: string, publicUrl: string }>}
 */
export async function requestPhotoUploadUrl({ contentType = 'image/webp', filename = 'photo.webp' }) {
  const headers = await apiHeaders({ 'Content-Type': 'application/json' });
  return withDeadline(15000, 'Preparing the upload timed out. Please try again.', async signal => {
    const response = await fetch(`${API_BASE_URL}/api/public-improvements/suggestions/upload-url`, {
      method: 'POST', headers, signal, body: JSON.stringify({ contentType, filename }),
    });
    const result = await response.json().catch(() => null);
    const data = result?.data;
    if (!response.ok || ![data?.uploadUrl, data?.publicUrl].every(isUploadUrl)) {
      throw new Error(result?.message || result?.error || 'Could not prepare the upload. Please try again.');
    }
    return data;
  });
}

/**
 * Upload image binary directly to Google Cloud Storage
 * @param {string} uploadUrl
 * @param {Blob} blob
 * @param {string} contentType
 * @returns {Promise<void>}
 */
export async function uploadPhotoBinary(uploadUrl, blob, contentType = 'image/webp') {
  const response = await withDeadline(60000, 'The image upload timed out. Please try again.', signal =>
    fetch(uploadUrl, { method: 'PUT', headers: { 'Content-Type': contentType }, body: blob, signal }));

  if (!response.ok) {
    throw new Error(`Direct GCS upload failed with HTTP ${response.status}: ${response.statusText}`);
  }
}

/**
 * Create a new civic suggestion
 * @param {Object} payload
 * @returns {Promise<Object>}
 */
export async function createSuggestion(payload) {
  // Only an acknowledged write may clear the draft. Once sent, losing the
  // connection (including while reading the body) does not imply rejection.
  const headers = await apiHeaders({ 'Content-Type': 'application/json' });
  const body = JSON.stringify(payload);
  let rejected = false;
  let newDoc;
  try {
    newDoc = await withDeadline(30000, 'Submission timed out.', async signal => {
      const response = await fetch(`${API_BASE_URL}/api/public-improvements/suggestions`, {
        method: 'POST', headers, body, signal,
      });
      // A gateway timeout can occur after the upstream service saved the idea.
      rejected = !response.ok && ![408, 502, 504].includes(response.status);
      const result = await response.json().catch(() => null);
      if (!response.ok) throw new Error(result?.message || result?.error || `API returned HTTP ${response.status}`);
      const receipt = result?.data ?? result;
      // Some API versions acknowledge a save with just its ID. Preserve the
      // visible fields for immediate viewing without copying contact details.
      const item = normalizeSuggestion({
        content: payload.content, location: payload.location,
        author: { name: payload.author?.name }, ...receipt,
      });
      if (!item) throw new Error('The server did not confirm the idea ID.');
      return item;
    });
  } catch (error) {
    if (rejected) throw error;
    throw Object.assign(new Error('We could not confirm whether your idea was saved.', { cause: error }), {
      outcomeUnknown: true,
    });
  }

  // Invalidate cache and prepend to local list
  listRequest++;
  if (suggestionsCache) {
    suggestionsCache = [newDoc, ...suggestionsCache];
  }
  latestReceipt = { key: String(newDoc.id), idea: newDoc, expires: Date.now() + CACHE_TTL_MS };

  return newDoc;
}

async function requestTextAssistance(endpoint, serviceName, text, options = {}) {
  // The optional summary shares its budget with verification. Do not start a
  // late request after the wizard has already used the description excerpt.
  const timeout = endpoint === 'summarize' ? 5000 : 20000;
  return withDeadline(timeout, `${serviceName} timed out. Please try again.`, async signal => {
    const headers = await apiHeaders({ 'Accept': 'application/json', 'Content-Type': 'application/json' });
    signal.throwIfAborted();
    const response = await fetch(`${API_BASE_URL}/api/assist/${endpoint}`, {
      method: 'POST', headers, signal, body: JSON.stringify({ text, ...options }),
    });
    const result = await response.json().catch(() => null);
    if (!response.ok) {
      throw new Error(result?.message || result?.error || `${serviceName} failed (HTTP ${response.status}).`);
    }
    if (typeof result?.data?.text !== 'string' || !result.data.text.trim()) {
      throw new Error(`${serviceName} returned an invalid response.`);
    }
    return result.data.text;
  });
}

export async function fixGrammarAndSpelling(text) {
  return requestTextAssistance('grammar', 'Grammar assistance', text);
}

export async function improveClarityAndStructure(text) {
  return requestTextAssistance('clarity', 'Clarity assistance', text);
}

export async function generateSuggestionSummary(text) {
  return requestTextAssistance('summarize', 'Summary generation', text, {
    type: 'imperative',
    max_sentences: 1,
    max_characters: 120,
  });
}
