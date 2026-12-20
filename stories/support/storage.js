// Storybook-only implementation of the production storage contract. It never
// reads or writes browser storage, so stories remain isolated and deterministic.
const values = new Map();
let theme = 'system';
let browseScroll = 0;
let readFailure = false;
let writeFailure = false;

export const DEFAULT_MARKER_SETTINGS = Object.freeze({
  markerZoomThreshold: 1,
  heatmapOpacity: 0,
  heatmapRadius: 8,
  markerPulseSpeed: 0.9,
  markerPulseScale: 1.65,
  markerBobAngle: 12,
  markerBobSpeed: 0.7,
  markerPulseEasing: 'ease-in-out',
  markerBobEasing: 'ease',
  markerSpotlightSize: 120,
  markerSpotlightFeather: 32,
});

function read(key) {
  if (readFailure) throw new Error('Catalog storage read failure');
  return values.has(key) ? values.get(key) : null;
}
function write(key, value) {
  if (writeFailure) throw new Error('Catalog storage write failure');
  values.set(key, value);
}
function remove(key) {
  if (writeFailure) throw new Error('Catalog storage write failure');
  values.delete(key);
}
function boundedNumber(key, fallback, min, max, integer = false) {
  try {
    const number = Number(read(key));
    if (!Number.isFinite(number) || number < min || number > max || (integer && !Number.isInteger(number))) return fallback;
    return number;
  } catch { return fallback; }
}
function setNumber(key, value, min, max, integer = false) {
  const number = Number(value);
  if (!Number.isFinite(number) || number < min || number > max || (integer && !Number.isInteger(number))) return;
  try { write(key, String(number)); } catch { /* Catalog write failures are intentionally contained. */ }
}
function boundedAnimation(key, fallback, min, max) { return boundedNumber(key, fallback, min, max); }
function setAnimation(key, value, min, max) { setNumber(key, value, min, max); }
function easing(key, fallback) {
  try {
    const value = read(key);
    return ['linear', 'ease', 'ease-in', 'ease-out', 'ease-in-out'].includes(value) ? value : fallback;
  } catch { return fallback; }
}
function setEasing(key, value) {
  if (!['linear', 'ease', 'ease-in', 'ease-out', 'ease-in-out'].includes(value)) return;
  try { write(key, value); } catch { /* Catalog write failures are intentionally contained. */ }
}

export function getStoredActiveInfoWindowSuggestionId() { try { return read('active-infowindow') || null; } catch { return null; } }
export function setStoredActiveInfoWindowSuggestionId(value) { try { value ? write('active-infowindow', String(value)) : remove('active-infowindow'); } catch { /* memory-only adapter */ } }
export function removeStoredActiveInfoWindowSuggestionId() { try { remove('active-infowindow'); } catch { /* memory-only adapter */ } }
export function getStoredAuthorProfile() { try { const value = JSON.parse(read('author-profile') || 'null'); return { name: typeof value?.name === 'string' ? value.name : '', email: typeof value?.email === 'string' ? value.email : '' }; } catch { return { name: '', email: '' }; } }
export function setStoredAuthorProfile(profile) { try { write('author-profile', JSON.stringify({ name: profile?.name || '', email: profile?.email || '' })); } catch { /* memory-only adapter */ } }
export function getInitialDraft() {
  const author = getStoredAuthorProfile();
  return { step: 1, summary: '', details: '', location: { latitude: null, longitude: null, address: '', description: '' }, photos: [], author };
}
export function loadWizardDraft() {
  const initial = getInitialDraft();
  try {
    const parsed = JSON.parse(read('wizard-draft') || 'null');
    return parsed && typeof parsed === 'object'
      ? { ...initial, ...parsed, author: { ...initial.author, ...parsed.author } }
      : initial;
  } catch { return initial; }
}
export function saveWizardDraft(value) { try { write('wizard-draft', JSON.stringify(value)); } catch { /* memory-only adapter */ } }
export function clearWizardDraft() { try { remove('wizard-draft'); } catch { /* memory-only adapter */ } }
export function getStoredTheme() { try { return read('theme') || theme; } catch { return theme; } }
export function setStoredTheme(value) { theme = value; try { write('theme', value); } catch { /* theme still works for this story */ } }
export function getCachedSuggestions() { try { return JSON.parse(read('cached-suggestions') || 'null'); } catch { return null; } }
export function setCachedSuggestions(data) { try { write('cached-suggestions', JSON.stringify({ timestamp: Date.now(), data })); } catch { /* memory-only adapter */ } }
export function getStoredBrowseTab() { try { return read('browse-tab') || 'streets'; } catch { return 'streets'; } }
export function setStoredBrowseTab(value) { try { write('browse-tab', value); } catch { /* memory-only adapter */ } }
export function getStoredMapView() { try { return JSON.parse(read('map-view') || 'null'); } catch { return null; } }
export function setStoredMapView(value) { try { write('map-view', JSON.stringify(value)); } catch { /* memory-only adapter */ } }
export function removeStoredMapView() { try { remove('map-view'); } catch { /* memory-only adapter */ } }
export function getStoredBrowseSort() { try { return ['newest', 'oldest', 'distance', 'popular'].includes(read('browse-sort')) ? read('browse-sort') : 'newest'; } catch { return 'newest'; } }
export function setStoredBrowseSort(value) { if (['newest', 'oldest', 'distance', 'popular'].includes(value)) { try { write('browse-sort', value); } catch { /* memory-only adapter */ } } }
export const getStoredMarkerZoomThreshold = () => boundedNumber('marker-zoom', DEFAULT_MARKER_SETTINGS.markerZoomThreshold, 1, 20, true);
export const setStoredMarkerZoomThreshold = value => setNumber('marker-zoom', value, 1, 20, true);
export const getStoredHeatmapOpacity = () => boundedNumber('heatmap-opacity', DEFAULT_MARKER_SETTINGS.heatmapOpacity, 0, 1);
export const setStoredHeatmapOpacity = value => setNumber('heatmap-opacity', value, 0, 1);
export const getStoredHeatmapRadius = () => boundedNumber('heatmap-radius', DEFAULT_MARKER_SETTINGS.heatmapRadius, 8, 160, true);
export const setStoredHeatmapRadius = value => setNumber('heatmap-radius', value, 8, 160, true);
export const getStoredMarkerPulseSpeed = () => boundedAnimation('pulse-speed', DEFAULT_MARKER_SETTINGS.markerPulseSpeed, 0.5, 2);
export const setStoredMarkerPulseSpeed = value => setAnimation('pulse-speed', value, 0.5, 2);
export const getStoredMarkerPulseScale = () => boundedAnimation('pulse-scale', DEFAULT_MARKER_SETTINGS.markerPulseScale, 1, 2);
export const setStoredMarkerPulseScale = value => setAnimation('pulse-scale', value, 1, 2);
export const getStoredMarkerBobAmount = () => boundedAnimation('bob-angle', DEFAULT_MARKER_SETTINGS.markerBobAngle, 0, 12);
export const setStoredMarkerBobAmount = value => setAnimation('bob-angle', value, 0, 12);
export const getStoredMarkerBobSpeed = () => boundedAnimation('bob-speed', DEFAULT_MARKER_SETTINGS.markerBobSpeed, 0.5, 2);
export const setStoredMarkerBobSpeed = value => setAnimation('bob-speed', value, 0.5, 2);
export const getStoredMarkerPulseEasing = () => easing('pulse-easing', DEFAULT_MARKER_SETTINGS.markerPulseEasing);
export const setStoredMarkerPulseEasing = value => setEasing('pulse-easing', value);
export const getStoredMarkerBobEasing = () => easing('bob-easing', DEFAULT_MARKER_SETTINGS.markerBobEasing);
export const setStoredMarkerBobEasing = value => setEasing('bob-easing', value);
export const getStoredMarkerSpotlightSize = () => boundedAnimation('spotlight-size', DEFAULT_MARKER_SETTINGS.markerSpotlightSize, 48, 480);
export const setStoredMarkerSpotlightSize = value => setAnimation('spotlight-size', value, 48, 480);
export const getStoredMarkerSpotlightFeather = () => boundedAnimation('spotlight-feather', DEFAULT_MARKER_SETTINGS.markerSpotlightFeather, 0, 96);
export const setStoredMarkerSpotlightFeather = value => setAnimation('spotlight-feather', value, 0, 96);
export function getStoredBrowseListScroll() { return browseScroll; }
export function setStoredBrowseListScroll(value) { browseScroll = Number.isFinite(Number(value)) ? Number(value) : 0; }
export function getStoredPresentationBrowseSnapshot() { try { return JSON.parse(read('presentation-browse-snapshot-v1') || 'null'); } catch { return null; } }
export function setStoredPresentationBrowseSnapshot(value) { try { if (value) write('presentation-browse-snapshot-v1', JSON.stringify(value)); else remove('presentation-browse-snapshot-v1'); } catch { /* optional in-memory snapshot */ } }

export function configureStorageScenario({ failReads = false, failWrites = false } = {}) {
  readFailure = Boolean(failReads);
  writeFailure = Boolean(failWrites);
}
export function resetStorage() {
  values.clear();
  theme = 'system';
  browseScroll = 0;
  readFailure = writeFailure = false;
}
