import { idea } from './fixtures.js';

const ideas = [
  { ...idea, id: '101', content: { ...idea.content, summary: idea.content.summary, details: 'Safer crossing visibility at Elm Street.', photos: idea.content.photos }, author: { uid: 'story-author', name: 'Morgan Lee', email: 'morgan@example.test' }, createdAt: idea.creationDate, status: 'open' },
  { ...idea, id: '102', content: { ...idea.content, summary: 'Connect the protected bike lane to the trail', details: 'Close the gap between the transit stop and the trail entrance.', photos: [] }, location: { ...idea.location, address: 'Main Street, Dallas, TX' }, author: { name: 'Riley Chen', email: '' }, createdAt: '2026-09-18T12:00:00Z', status: 'open' },
  { ...idea, id: '103', content: { ...idea.content, summary: 'Add shade beside the bus stop', details: 'Plant trees and add a sheltered waiting area.', photos: idea.content.photos }, location: { ...idea.location, address: 'Ross Avenue, Dallas, TX' }, author: { name: 'Sam Patel', email: '' }, createdAt: '2026-08-02T12:00:00Z', status: 'open' },
];
const recommendations = [
  { id: 'catalog-crossing-audit', summary: 'Request a crossing safety audit', instructions: 'Document sight lines, traffic speed and pedestrian volumes.', why: 'A field audit helps the city choose a practical treatment.', sourceUrl: 'https://example.test/crossing-audit' },
  { id: 'catalog-contact-district', summary: 'Contact the district office', instructions: 'Share the location and describe the observed conflict.', why: 'The district office can route the concern to transportation staff.' },
];
let scenario = { state: 'success', delayMs: 0, failWrites: false, pendingSubmission: false };
let created = [];

function abortError() { return Object.assign(new Error('The catalog request was cancelled.'), { name: 'AbortError' }); }
function response(signal) {
  if (scenario.state === 'pending') return new Promise((resolve, reject) => signal?.addEventListener('abort', () => reject(abortError()), { once: true }));
  if (signal?.aborted) return Promise.reject(abortError());
  if (scenario.delayMs > 0) return new Promise((resolve, reject) => {
    const timer = setTimeout(resolve, scenario.delayMs);
    signal?.addEventListener('abort', () => { clearTimeout(timer); reject(abortError()); }, { once: true });
  });
  return Promise.resolve();
}
async function before(signal) {
  await response(signal);
  if (scenario.state === 'error') throw new Error('Catalog service is temporarily unavailable.');
}
function view(list = ideas) { return scenario.state === 'empty' ? [] : [...list, ...created]; }

export const API_BASE_URL = 'https://catalog.invalid';
export async function apiHeaders(headers = {}) { return { ...headers }; }
export async function getSuggestions(_forceRefresh = false, { signal } = {}) { await before(signal); return view(); }
export async function getSuggestionById(id, _forceRefresh = false) {
  await before();
  const value = view().find(item => String(item.id) === String(id));
  if (!value) throw new Error(`Idea ${id} is unavailable in this catalog scenario.`);
  return value;
}
export async function getSuggestionRepresentatives(_id, { signal } = {}) {
  await before(signal);
  if (scenario.state === 'empty') return [];
  return [{ id: 'rep-1', name: 'Jordan Alvarez', title: 'City Council District 14', boundary: { entityName: 'City of Dallas', districtName: 'District 14' }, emails: ['office@example.test'], phones: [], webpage_url: 'https://example.test/district-14' }];
}
export async function getSuggestionBoundaries(_id, { signal } = {}) {
  await before(signal);
  return scenario.state === 'empty' ? [] : [{ name: 'Dallas', entityName: 'City of Dallas', districtName: 'District 14' }];
}
export async function getSuggestionRecommendedActions(_id, { signal } = {}) { await before(signal); return scenario.state === 'empty' ? [] : recommendations; }
export async function matchSuggestionRecommendations(_input, { signal } = {}) { await before(signal); return scenario.state === 'empty' ? [] : recommendations; }
export async function requestPhotoUploadUrl({ filename = 'photo.webp' } = {}) {
  await before();
  if (scenario.failWrites) throw new Error('Photo upload is unavailable in this catalog scenario.');
  return { uploadUrl: `memory://upload/${encodeURIComponent(filename)}`, publicUrl: `https://catalog.invalid/photos/${encodeURIComponent(filename)}` };
}
export async function uploadPhotoBinary(url) {
  if (!String(url).startsWith('memory://upload/')) throw new Error('Unknown catalog upload URL.');
  if (scenario.failWrites) throw new Error('Photo upload is unavailable in this catalog scenario.');
}
export async function createSuggestion(payload) {
  await before();
  if (scenario.pendingSubmission) return new Promise(() => {});
  if (scenario.failWrites) throw new Error('Idea submission is unavailable in this catalog scenario.');
  const result = { ...payload, id: `story-created-${created.length + 1}`, createdAt: new Date('2026-10-01T12:00:00Z').toISOString(), status: 'open' };
  created.unshift(result);
  return result;
}
export async function fixGrammarAndSpelling(text) { await before(); return String(text).trim(); }
export async function improveClarityAndStructure(text) { await before(); return String(text).trim(); }
export async function generateSuggestionSummary(text) { await before(); return String(text).trim().slice(0, 120); }

export function configureApiScenario(value = {}) { scenario = { ...scenario, ...value }; }
export function resetApiScenario() { scenario = { state: 'success', delayMs: 0, failWrites: false, pendingSubmission: false }; created = []; }
export function getApiScenario() { return { ...scenario }; }
